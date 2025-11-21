/*!
web-gtc-analyzer
Copyright (C) 2024 Patryk Orwat

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program.  If not, see <http://www.gnu.org/licenses/>.
*/

import React, { useState, useEffect, useCallback, useRef } from 'react';

import Container from '@mui/material/Container';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import LinearProgress from '@mui/material/LinearProgress';

import { LineChart } from '@mui/x-charts/LineChart';

import { TinyGTCScpi } from '../device/scpi';
import { downloadFile } from '../utils/io';

interface GpsStatusProps {
  scpi: TinyGTCScpi | null;
  connected: boolean;
}

interface GpsData {
  timestamp: number;
  utcTime: string;
  utcDate: string;
  timebaseState: string;
  lockMode: string;
}

interface TimebaseHistory {
  timestamp: number;
  state: string;
}

const MAX_HISTORY_POINTS = 100;

function GpsStatus({ scpi, connected }: GpsStatusProps) {
  const [monitoring, setMonitoring] = useState(false);
  const [gpsData, setGpsData] = useState<GpsData | null>(null);
  const [timebaseHistory, setTimebaseHistory] = useState<TimebaseHistory[]>([]);
  const [lockMode, setLockMode] = useState<'gps' | 'int' | 'ext'>('gps');

  const monitorIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const fetchGpsData = useCallback(async () => {
    if (!scpi) return;

    try {
      const [utcTime, utcDate, timebaseState, currentLockMode] = await Promise.all([
        scpi.getUtcTime().catch(() => 'N/A'),
        scpi.getUtcDate().catch(() => 'N/A'),
        scpi.getTimebaseState().catch(() => 'Unknown'),
        scpi.getTimebaseLock().catch(() => 'Unknown'),
      ]);

      const timestamp = Date.now();

      setGpsData({
        timestamp,
        utcTime,
        utcDate,
        timebaseState,
        lockMode: currentLockMode,
      });

      setTimebaseHistory(prev => {
        const newHistory = [...prev, { timestamp, state: timebaseState }];
        if (newHistory.length > MAX_HISTORY_POINTS) {
          return newHistory.slice(-MAX_HISTORY_POINTS);
        }
        return newHistory;
      });
    } catch (error) {
      console.error('Failed to fetch GPS data:', error);
    }
  }, [scpi]);

  const startMonitoring = useCallback(async () => {
    if (!scpi || !connected) return;

    setMonitoring(true);
    setTimebaseHistory([]);

    await fetchGpsData();
    monitorIntervalRef.current = setInterval(fetchGpsData, 1000);
  }, [scpi, connected, fetchGpsData]);

  const stopMonitoring = useCallback(() => {
    if (monitorIntervalRef.current) {
      clearInterval(monitorIntervalRef.current);
      monitorIntervalRef.current = null;
    }
    setMonitoring(false);
  }, []);

  const handleSetLockMode = useCallback(async () => {
    if (!scpi || !connected) return;

    try {
      await scpi.setTimebaseLock(lockMode);
      await fetchGpsData();
    } catch (error) {
      console.error('Failed to set lock mode:', error);
    }
  }, [scpi, connected, lockMode, fetchGpsData]);

  useEffect(() => {
    return () => {
      if (monitorIntervalRef.current) {
        clearInterval(monitorIntervalRef.current);
      }
    };
  }, []);

  const handleDownload = () => {
    if (timebaseHistory.length === 0) return;

    const header = 'Timestamp,Timebase State\n';
    const data = timebaseHistory.map(h => `${h.timestamp},${h.state}`).join('\n');
    const csv = header + data;
    downloadFile(
      `gps-status-${new Date().toISOString()}.csv`,
      'data:text/csv;charset=UTF-8,' + encodeURIComponent(csv)
    );
  };

  const getStatusColor = (state: string): 'success' | 'warning' | 'error' | 'default' => {
    const lowerState = state.toLowerCase();
    if (lowerState.includes('lock') || lowerState.includes('gps')) return 'success';
    if (lowerState.includes('search') || lowerState.includes('wait')) return 'warning';
    if (lowerState.includes('error') || lowerState.includes('fail')) return 'error';
    return 'default';
  };

  const getLockProgress = (state: string): number => {
    const lowerState = state.toLowerCase();
    if (lowerState.includes('lock')) return 100;
    if (lowerState.includes('fine')) return 80;
    if (lowerState.includes('coarse')) return 60;
    if (lowerState.includes('search')) return 40;
    if (lowerState.includes('wait')) return 20;
    return 0;
  };

  return (
    <Container maxWidth="lg">
      {!connected && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Connect to TinyGTC to monitor GPS status
        </Alert>
      )}

      <Box sx={{ marginTop: '30px' }}>
        {/* GPS Status Cards */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  UTC Time
                </Typography>
                <Typography variant="h3" sx={{ fontFamily: 'monospace', color: 'primary.main' }}>
                  {gpsData?.utcTime || '---'}
                </Typography>
                <Typography variant="subtitle1" sx={{ color: 'text.secondary' }}>
                  Date: {gpsData?.utcDate || '---'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Timebase Status
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                  <Chip
                    label={gpsData?.timebaseState || 'Unknown'}
                    color={getStatusColor(gpsData?.timebaseState || '')}
                    size="medium"
                  />
                  <Chip
                    label={`Lock: ${gpsData?.lockMode || 'Unknown'}`}
                    variant="outlined"
                    size="medium"
                  />
                </Box>
                <Box sx={{ width: '100%' }}>
                  <LinearProgress
                    variant="determinate"
                    value={getLockProgress(gpsData?.timebaseState || '')}
                    sx={{ height: 10, borderRadius: 5 }}
                  />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Controls */}
        <Stack direction="row" spacing={2} sx={{ mb: 3, flexWrap: 'wrap', gap: 2 }}>
          <Button
            variant="contained"
            color={monitoring ? 'error' : 'success'}
            onClick={monitoring ? stopMonitoring : startMonitoring}
            disabled={!connected}
          >
            {monitoring ? 'Stop Monitoring' : 'Start Monitoring'}
          </Button>

          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Lock Mode</InputLabel>
            <Select
              value={lockMode}
              label="Lock Mode"
              onChange={(e) => setLockMode(e.target.value as 'gps' | 'int' | 'ext')}
            >
              <MenuItem value="gps">GPS</MenuItem>
              <MenuItem value="int">Internal</MenuItem>
              <MenuItem value="ext">External</MenuItem>
            </Select>
          </FormControl>

          <Button
            variant="outlined"
            onClick={handleSetLockMode}
            disabled={!connected}
          >
            Set Lock Mode
          </Button>

          <Button
            onClick={handleDownload}
            disabled={timebaseHistory.length === 0}
          >
            Download CSV
          </Button>
        </Stack>

        {/* Status History Table */}
        <TableContainer component={Paper} sx={{ mb: 3, maxHeight: 300 }}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell>Time</TableCell>
                <TableCell>Timebase State</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {timebaseHistory.slice(-20).reverse().map((entry, index) => (
                <TableRow key={index}>
                  <TableCell>
                    {new Date(entry.timestamp).toLocaleTimeString()}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={entry.state}
                      color={getStatusColor(entry.state)}
                      size="small"
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Status History Chart */}
        {timebaseHistory.length > 1 && (
          <Box>
            <Typography variant="h6" gutterBottom>
              Lock Progress History
            </Typography>
            <LineChart
              width={900}
              height={300}
              series={[
                {
                  data: timebaseHistory.map(h => getLockProgress(h.state)),
                  label: 'Lock Progress (%)',
                  showMark: false,
                  color: '#33CC66',
                  area: true,
                },
              ]}
              xAxis={[{
                scaleType: 'linear',
                data: timebaseHistory.map((_, i) => i),
                label: 'Sample',
              }]}
              yAxis={[{
                min: 0,
                max: 100,
                label: 'Lock Progress (%)',
              }]}
            />
          </Box>
        )}

        {/* GNSS Information Panel */}
        <Card sx={{ mt: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              About TinyGTC GPSDO
            </Typography>
            <Typography variant="body2" paragraph>
              The TinyGTC features a GPS-disciplined oscillator (GPSDO) that provides
              highly accurate timing reference. The device uses GPS satellites to
              discipline its internal oscillator, achieving excellent long-term stability.
            </Typography>
            <Typography variant="body2" paragraph>
              <strong>Timebase States:</strong>
            </Typography>
            <ul>
              <li><Typography variant="body2">GPS Lock - Full GPS disciplining active</Typography></li>
              <li><Typography variant="body2">Fine Adjust - Fine-tuning the oscillator</Typography></li>
              <li><Typography variant="body2">Coarse Adjust - Initial oscillator adjustment</Typography></li>
              <li><Typography variant="body2">Searching - Looking for GPS satellites</Typography></li>
              <li><Typography variant="body2">Internal - Using internal reference only</Typography></li>
            </ul>
          </CardContent>
        </Card>
      </Box>
    </Container>
  );
}

export default GpsStatus;
