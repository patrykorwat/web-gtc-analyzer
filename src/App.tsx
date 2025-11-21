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

import './App.css';

import React, { useState, useCallback } from 'react';

import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import MuiDrawer, { drawerClasses } from '@mui/material/Drawer';
import { styled } from '@mui/material/styles';

import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Divider from '@mui/material/Divider';

import SpeedIcon from '@mui/icons-material/Speed';
import SatelliteAltIcon from '@mui/icons-material/SatelliteAlt';
import TimerIcon from '@mui/icons-material/Timer';
import AccessTimeIcon from '@mui/icons-material/AccessTime';

import Typography from '@mui/material/Typography';
import Breadcrumbs, { breadcrumbsClasses } from '@mui/material/Breadcrumbs';
import NavigateNextRoundedIcon from '@mui/icons-material/NavigateNextRounded';
import Button from '@mui/material/Button';

import FrequencyCounter from './pages/FrequencyCounter';
import GpsStatus from './pages/GpsStatus';
import TimeInterval from './pages/TimeInterval';
import PhaseCounter from './pages/PhaseCounter';

import { SerialConnection, connectToDevice, disconnectDevice } from './device/serial';
import { TinyGTCScpi } from './device/scpi';

const darkTheme = createTheme({
  palette: {
    mode: 'dark',
  },
});

const drawerWidth = 240;

const Drawer = styled(MuiDrawer)({
  width: drawerWidth,
  flexShrink: 0,
  boxSizing: 'border-box',
  mt: 10,
  [`& .${drawerClasses.paper}`]: {
    width: drawerWidth,
    boxSizing: 'border-box',
  },
});

const StyledBreadcrumbs = styled(Breadcrumbs)(({ theme }) => ({
  margin: theme.spacing(1, 0),
  [`& .${breadcrumbsClasses.separator}`]: {
    color: ((theme as any).vars || theme).palette.action.disabled,
    margin: 1,
  },
  [`& .${breadcrumbsClasses.ol}`]: {
    alignItems: 'center',
  },
}));

interface MenuItem {
  text?: string;
  icon?: React.ReactNode;
  group?: string;
}

const mainListItems: MenuItem[] = [
  { group: 'Measurements' },
  { text: 'Frequency Counter', icon: <SpeedIcon /> },
  { text: 'Time Interval', icon: <TimerIcon /> },
  { text: 'Phase Counter', icon: <AccessTimeIcon /> },
  { group: 'GNSS' },
  { text: 'GPS Status', icon: <SatelliteAltIcon /> },
];

function App() {
  const [menuSelection, setMenuSelection] = useState(1);
  const [connection, setConnection] = useState<SerialConnection | null>(null);
  const [scpi, setScpi] = useState<TinyGTCScpi | null>(null);
  const [deviceInfo, setDeviceInfo] = useState<string>('');

  const handleConnect = useCallback(async () => {
    try {
      const conn = await connectToDevice();
      setConnection(conn);

      const scpiInstance = new TinyGTCScpi(conn);
      setScpi(scpiInstance);

      // Get device identity
      try {
        const identity = await scpiInstance.getIdentity();
        setDeviceInfo(identity);
      } catch {
        setDeviceInfo('TinyGTC Connected');
      }
    } catch (error) {
      console.error('Failed to connect:', error);
      alert('Failed to connect to TinyGTC. Make sure the device is connected and try again.');
    }
  }, []);

  const handleDisconnect = useCallback(async () => {
    if (connection) {
      try {
        await disconnectDevice(connection);
      } catch (error) {
        console.error('Error disconnecting:', error);
      }
      setConnection(null);
      setScpi(null);
      setDeviceInfo('');
    }
  }, [connection]);

  const getCurrentPage = () => {
    switch (menuSelection) {
      case 1:
        return <FrequencyCounter scpi={scpi} connected={!!connection} />;
      case 2:
        return <TimeInterval scpi={scpi} connected={!!connection} />;
      case 3:
        return <PhaseCounter scpi={scpi} connected={!!connection} />;
      case 5:
        return <GpsStatus scpi={scpi} connected={!!connection} />;
      default:
        return <FrequencyCounter scpi={scpi} connected={!!connection} />;
    }
  };

  const getPageTitle = (): string => {
    const item = mainListItems[menuSelection];
    return item?.text || 'Frequency Counter';
  };

  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <Box sx={{ display: 'flex' }}>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            [`& .${drawerClasses.paper}`]: {
              backgroundColor: 'rgb(28, 31, 32)',
            },
          }}
        >
          <Stack sx={{ flexGrow: 1, p: 1, justifyContent: 'space-between' }}>
            <List dense>
              {mainListItems.map((item, index) => (
                <ListItem key={index} disablePadding sx={{ display: 'block' }}>
                  {item.group !== undefined ? (
                    <>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, mt: 2, ml: 2 }}>
                        {item.group}
                      </Typography>
                      <Divider />
                    </>
                  ) : (
                    <ListItemButton
                      selected={index === menuSelection}
                      onClick={() => setMenuSelection(index)}
                    >
                      <ListItemIcon>{item.icon}</ListItemIcon>
                      <ListItemText primary={item.text} />
                    </ListItemButton>
                  )}
                </ListItem>
              ))}
            </List>
          </Stack>
          <Stack
            direction="column"
            sx={{
              p: 2,
              gap: 1,
              alignItems: 'center',
              borderTop: '1px solid',
              borderColor: 'divider',
            }}
          >
            <Button
              variant="contained"
              color={connection ? 'error' : 'primary'}
              onClick={connection ? handleDisconnect : handleConnect}
              fullWidth
            >
              {connection ? 'Disconnect' : 'Connect TinyGTC'}
            </Button>
            {deviceInfo && (
              <Typography variant="caption" sx={{ color: 'text.secondary', textAlign: 'center' }}>
                {deviceInfo}
              </Typography>
            )}
            <Box sx={{ mt: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                Web GTC Analyzer
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                <Button
                  size="small"
                  onClick={() => window.open('https://github.com/patrykorwat/web-gtc-analyzer', '_blank')}
                >
                  GitHub
                </Button>
              </Typography>
            </Box>
          </Stack>
        </Drawer>

        {/* Main content */}
        <Box
          component="main"
          sx={() => ({
            flexGrow: 1,
            overflow: 'auto',
          })}
        >
          <Stack
            spacing={2}
            sx={{
              alignItems: 'center',
              mx: 3,
              pb: 5,
              mt: { xs: 8, md: 0 },
            }}
          >
            <Stack
              direction="row"
              sx={{
                display: { xs: 'none', md: 'flex' },
                width: '100%',
                alignItems: { xs: 'flex-start', md: 'center' },
                justifyContent: 'space-between',
                maxWidth: { sm: '100%', md: '1700px' },
                pt: 1.5,
              }}
              spacing={2}
            >
              <StyledBreadcrumbs
                aria-label="breadcrumb"
                separator={<NavigateNextRoundedIcon fontSize="small" />}
              >
                <Typography variant="body1">Web GTC Analyzer</Typography>
                <Typography variant="body1">TinyGTC</Typography>
                <Typography variant="body1" sx={{ color: 'text.primary', fontWeight: 600 }}>
                  {getPageTitle()}
                </Typography>
              </StyledBreadcrumbs>
            </Stack>
            {getCurrentPage()}
          </Stack>
        </Box>
      </Box>
    </ThemeProvider>
  );
}

export default App;
