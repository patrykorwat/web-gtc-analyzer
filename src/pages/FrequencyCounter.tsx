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
import ButtonGroup from '@mui/material/ButtonGroup';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';

import { LineChart } from '@mui/x-charts/LineChart';

import NumberInput from '../components/NumberInput';
import { TinyGTCScpi, InputSource, TriggerSlope } from '../device/scpi';
import { formatFrequency, downloadFile } from '../utils/io';

interface FrequencyCounterProps {
  scpi: TinyGTCScpi | null;
  connected: boolean;
}

interface MeasurementData {
  timestamp: number;
  frequency: number;
}

const MAX_CHART_POINTS = 500;

function FrequencyCounter({ scpi, connected }: FrequencyCounterProps) {
  const [channel, setChannel] = useState<1 | 2>(1);
  const [inputSource, setInputSource] = useState<InputSource>('a');
  const [gateTime, setGateTime] = useState<number>(1);
  const [triggerSlope, setTriggerSlope] = useState<TriggerSlope>('pos');
  const [triggerLevel, setTriggerLevel] = useState<number>(0);

  const [measuring, setMeasuring] = useState(false);
  const [currentFrequency, setCurrentFrequency] = useState<number | null>(null);
  const [measurements, setMeasurements] = useState<MeasurementData[]>([]);
  const [statistics, setStatistics] = useState<{
    avg: number | null;
    min: number | null;
    max: number | null;
    stdDev: number | null;
  }>({ avg: null, min: null, max: null, stdDev: null });

  const measurementIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const startMeasurement = useCallback(async () => {
    if (!scpi || !connected) return;

    try {
      // Configure input
      await scpi.setInputSource(channel, inputSource);
      await scpi.setGateTime(channel, gateTime);
      await scpi.setTriggerSlope(channel, triggerSlope);
      await scpi.setTriggerLevel(channel, triggerLevel);
      await scpi.configureFrequency(channel);

      setMeasuring(true);
      setMeasurements([]);

      // Start continuous measurement
      const measureLoop = async () => {
        if (!scpi) return;
        try {
          const freq = await scpi.measureFrequency(channel);
          const timestamp = Date.now();

          setCurrentFrequency(freq);
          setMeasurements(prev => {
            const newData = [...prev, { timestamp, frequency: freq }];
            // Keep only last MAX_CHART_POINTS
            if (newData.length > MAX_CHART_POINTS) {
              return newData.slice(-MAX_CHART_POINTS);
            }
            return newData;
          });
        } catch (error) {
          console.error('Measurement error:', error);
        }
      };

      // Initial measurement
      await measureLoop();

      // Set up interval for continuous measurements
      measurementIntervalRef.current = setInterval(measureLoop, gateTime * 1000 + 100);
    } catch (error) {
      console.error('Failed to start measurement:', error);
      setMeasuring(false);
    }
  }, [scpi, connected, channel, inputSource, gateTime, triggerSlope, triggerLevel]);

  const stopMeasurement = useCallback(() => {
    if (measurementIntervalRef.current) {
      clearInterval(measurementIntervalRef.current);
      measurementIntervalRef.current = null;
    }
    setMeasuring(false);
  }, []);

  // Calculate statistics when measurements change
  useEffect(() => {
    if (measurements.length === 0) {
      setStatistics({ avg: null, min: null, max: null, stdDev: null });
      return;
    }

    const frequencies = measurements.map(m => m.frequency);
    const avg = frequencies.reduce((a, b) => a + b, 0) / frequencies.length;
    const min = Math.min(...frequencies);
    const max = Math.max(...frequencies);
    const variance = frequencies.reduce((sum, val) => sum + Math.pow(val - avg, 2), 0) / frequencies.length;
    const stdDev = Math.sqrt(variance);

    setStatistics({ avg, min, max, stdDev });
  }, [measurements]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (measurementIntervalRef.current) {
        clearInterval(measurementIntervalRef.current);
      }
    };
  }, []);

  const handleReset = () => {
    setMeasurements([]);
    setCurrentFrequency(null);
    setStatistics({ avg: null, min: null, max: null, stdDev: null });
  };

  const handleDownload = () => {
    if (measurements.length === 0) return;

    const header = 'Timestamp,Frequency (Hz)\n';
    const data = measurements.map(m => `${m.timestamp},${m.frequency}`).join('\n');
    const csv = header + data;
    downloadFile(
      `frequency-${new Date().toISOString()}.csv`,
      'data:text/csv;charset=UTF-8,' + encodeURIComponent(csv)
    );
  };

  const chartXData = measurements.map((_, i) => i);
  const chartYData = measurements.map(m => m.frequency);

  return (
    <Container maxWidth="lg">
      {!connected && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Connect to TinyGTC to start measurements
        </Alert>
      )}

      <Box sx={{ marginTop: '30px' }}>
        {/* Current Frequency Display */}
        <Card sx={{ mb: 3, bgcolor: 'background.paper' }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Current Frequency
            </Typography>
            <Typography variant="h2" sx={{ fontFamily: 'monospace', color: 'primary.main' }}>
              {currentFrequency !== null ? formatFrequency(currentFrequency) : '---'}
            </Typography>
          </CardContent>
        </Card>

        {/* Controls */}
        <Stack direction="row" spacing={2} sx={{ mb: 3, flexWrap: 'wrap', gap: 2 }}>
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Channel</InputLabel>
            <Select
              value={channel}
              label="Channel"
              onChange={(e) => setChannel(e.target.value as 1 | 2)}
              disabled={measuring}
            >
              <MenuItem value={1}>Channel 1</MenuItem>
              <MenuItem value={2}>Channel 2</MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Input Source</InputLabel>
            <Select
              value={inputSource}
              label="Input Source"
              onChange={(e) => setInputSource(e.target.value as InputSource)}
              disabled={measuring}
            >
              <MenuItem value="a">Input A</MenuItem>
              <MenuItem value="b">Input B</MenuItem>
              <MenuItem value="out">Output</MenuItem>
              <MenuItem value="ref">Reference</MenuItem>
            </Select>
          </FormControl>

          <NumberInput
            label="Gate Time (s)"
            value={gateTime}
            onChange={(_, val) => val !== null && setGateTime(val)}
            min={0.001}
            max={10}
            step={0.1}
            disabled={measuring}
          />

          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Trigger Slope</InputLabel>
            <Select
              value={triggerSlope}
              label="Trigger Slope"
              onChange={(e) => setTriggerSlope(e.target.value as TriggerSlope)}
              disabled={measuring}
            >
              <MenuItem value="pos">Positive</MenuItem>
              <MenuItem value="neg">Negative</MenuItem>
            </Select>
          </FormControl>

          <NumberInput
            label="Trigger Level (V)"
            value={triggerLevel}
            onChange={(_, val) => val !== null && setTriggerLevel(val)}
            min={-5}
            max={5}
            step={0.1}
            disabled={measuring}
          />
        </Stack>

        {/* Action Buttons */}
        <Stack direction="row" spacing={2} sx={{ mb: 3 }}>
          <ButtonGroup variant="contained">
            <Button
              color="success"
              onClick={startMeasurement}
              disabled={!connected || measuring}
            >
              Start
            </Button>
            <Button
              color="error"
              onClick={stopMeasurement}
              disabled={!measuring}
            >
              Stop
            </Button>
          </ButtonGroup>
          <Button onClick={handleReset} disabled={measuring}>
            Reset
          </Button>
          <Button onClick={handleDownload} disabled={measurements.length === 0}>
            Download CSV
          </Button>
        </Stack>

        {/* Statistics */}
        <TableContainer component={Paper} sx={{ mb: 3 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Statistic</TableCell>
                <TableCell align="right">Value</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableCell>Samples</TableCell>
                <TableCell align="right">{measurements.length}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Average</TableCell>
                <TableCell align="right">
                  {statistics.avg !== null ? formatFrequency(statistics.avg) : '---'}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Minimum</TableCell>
                <TableCell align="right">
                  {statistics.min !== null ? formatFrequency(statistics.min) : '---'}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Maximum</TableCell>
                <TableCell align="right">
                  {statistics.max !== null ? formatFrequency(statistics.max) : '---'}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell>Std Dev</TableCell>
                <TableCell align="right">
                  {statistics.stdDev !== null ? formatFrequency(statistics.stdDev) : '---'}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>

        {/* Chart */}
        {measurements.length > 1 && (
          <Box>
            <Typography variant="h6" gutterBottom>
              Frequency Over Time
            </Typography>
            <LineChart
              width={900}
              height={400}
              series={[
                {
                  data: chartYData,
                  label: 'Frequency (Hz)',
                  showMark: false,
                  color: '#3399FF',
                },
              ]}
              xAxis={[{ scaleType: 'linear', data: chartXData, label: 'Sample' }]}
              yAxis={[{ label: 'Frequency (Hz)' }]}
            />
          </Box>
        )}
      </Box>
    </Container>
  );
}

export default FrequencyCounter;
