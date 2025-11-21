# Web GTC Analyzer

Web-based interface for TinyGTC GNSS counter/timer with built-in GPSDO. This application connects to your TinyGTC device via Web Serial API and provides a modern interface for:

- **Frequency Counter** - High-precision frequency measurements with statistics and charting
- **Time Interval** - Time interval measurements with 40ps resolution
- **Phase Counter** - Phase measurements in degrees
- **GPS Status** - Monitor GPSDO lock status, UTC time, and timebase state

## Features

- Real-time measurements with live charts
- Statistical analysis (average, min, max, standard deviation)
- CSV data export for further analysis
- Dark theme UI
- No installation required - runs in browser

## Supported Browsers

- Chrome 89+
- Edge 89+
- Opera 76+

(Web Serial API required - not supported in Firefox or Safari)

## Getting Started

### Online Version

Visit the hosted version at: https://patrykorwat.github.io/web-gtc-analyzer/

### Local Development

```bash
# Install dependencies
npm install

# Start development server
npm start

# Build for production
npm run build
```

## Hardware Requirements

- TinyGTC device (USB VID: 0x0483, PID: 0x5740)
- USB connection to computer

## Usage

1. Connect your TinyGTC device via USB
2. Open the application in a supported browser
3. Click "Connect TinyGTC" in the sidebar
4. Select your device from the browser's serial port picker
5. Navigate to the desired measurement page
6. Configure measurement parameters
7. Click "Start" to begin measurements

## SCPI Commands

The application communicates with TinyGTC using SCPI commands over serial. Key commands:

- `*IDN?` - Device identification
- `meas:freq?` - Frequency measurement
- `meas:tint?` - Time interval measurement
- `meas:phas?` - Phase measurement
- `tbas:state?` - Timebase/GPS lock state
- `sys:time?` - UTC time

For full SCPI documentation, see: https://www.tinydevices.org/wiki/pmwiki.php?n=TinyGTC.SCPI

## Video Ideas for TinyGTC Content

### GPS Interference Detection
1. **Detecting GPS Jamming in the Baltic Sea Region** - Monitor C/N0 degradation across GPS, GLONASS, Galileo, BeiDou
2. **GPS Spoofing Detection** - Monitor 1PPS accuracy, detect position jumps and clock drift anomalies
3. **Multi-Constellation GNSS Resilience** - Compare GPS-only vs multi-constellation performance

### Technical Deep-Dives
4. **Building a GNSS Monitoring Station** - Complete setup with long-term ADEV analysis
5. **Understanding GPSDO Performance** - Document lock process, frequency error convergence
6. **High-Precision Time Synchronization** - Sub-microsecond sync for distributed sensors

### Practical Applications
7. **Correlating GPS Interference with Marine Traffic** - Overlay signal quality with AIS data
8. **GNSS Signal Quality Mapping** - Portable setup for drive-around data collection

## License

GNU Affero General Public License v3.0 - see LICENSE file

## Related Projects

- [web-spectrum](https://github.com/patrykorwat/web-spectrum) - Web-based spectrum analyzer for TinySA Ultra and RTL-SDR
