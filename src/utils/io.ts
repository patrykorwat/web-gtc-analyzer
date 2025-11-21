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

export function downloadFile(filename: string, dataUrl: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function formatFrequency(freq: number): string {
  if (freq >= 1e9) {
    return `${(freq / 1e9).toFixed(6)} GHz`;
  } else if (freq >= 1e6) {
    return `${(freq / 1e6).toFixed(6)} MHz`;
  } else if (freq >= 1e3) {
    return `${(freq / 1e3).toFixed(6)} kHz`;
  } else {
    return `${freq.toFixed(6)} Hz`;
  }
}

export function formatTime(seconds: number): string {
  if (seconds >= 1) {
    return `${seconds.toFixed(9)} s`;
  } else if (seconds >= 1e-3) {
    return `${(seconds * 1e3).toFixed(6)} ms`;
  } else if (seconds >= 1e-6) {
    return `${(seconds * 1e6).toFixed(3)} us`;
  } else if (seconds >= 1e-9) {
    return `${(seconds * 1e9).toFixed(3)} ns`;
  } else {
    return `${(seconds * 1e12).toFixed(3)} ps`;
  }
}

export function formatNumber(value: number, precision: number = 6): string {
  if (Math.abs(value) >= 1e9) {
    return `${(value / 1e9).toFixed(precision)} G`;
  } else if (Math.abs(value) >= 1e6) {
    return `${(value / 1e6).toFixed(precision)} M`;
  } else if (Math.abs(value) >= 1e3) {
    return `${(value / 1e3).toFixed(precision)} k`;
  } else if (Math.abs(value) >= 1) {
    return value.toFixed(precision);
  } else if (Math.abs(value) >= 1e-3) {
    return `${(value * 1e3).toFixed(precision)} m`;
  } else if (Math.abs(value) >= 1e-6) {
    return `${(value * 1e6).toFixed(precision)} u`;
  } else if (Math.abs(value) >= 1e-9) {
    return `${(value * 1e9).toFixed(precision)} n`;
  } else {
    return `${(value * 1e12).toFixed(precision)} p`;
  }
}
