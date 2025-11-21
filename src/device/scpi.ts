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

import { SerialConnection, sendCommand, sendCommandAndRead } from './serial';

// Measurement types
export type MeasurementType = 'freq' | 'per' | 'tint' | 'phas' | 'count' | 'tcount' | 'level';
export type InputSource = 'a' | 'b' | 'out' | 'ref';
export type TriggerSlope = 'pos' | 'neg';
export type Impedance = '50' | '1e6';
export type Prescaler = 'off' | 'on' | '6G';

export interface InputConfig {
  source: InputSource;
  gate: number | 'ext';
  level: number;
  slope: TriggerSlope;
  impedance: Impedance;
  prescaler: Prescaler;
}

export interface GpsStatus {
  locked: boolean;
  satellites: number;
  utcTime: string;
  utcDate: string;
  latitude: number;
  longitude: number;
  altitude: number;
}

export interface Measurement {
  timestamp: number;
  channel: number;
  type: MeasurementType;
  value: number;
  unit: string;
}

// SCPI Commands for TinyGTC
export class TinyGTCScpi {
  constructor(private connection: SerialConnection) {}

  // Identity
  async getIdentity(): Promise<string> {
    return sendCommandAndRead(this.connection, '*IDN?');
  }

  // Measurement commands
  async measureFrequency(channel: 1 | 2 = 1): Promise<number> {
    const response = await sendCommandAndRead(this.connection, `meas${channel}:freq?`);
    return parseFloat(response);
  }

  async measurePeriod(channel: 1 | 2 = 1): Promise<number> {
    const response = await sendCommandAndRead(this.connection, `meas${channel}:per?`);
    return parseFloat(response);
  }

  async measureTimeInterval(channel: 1 | 2 = 1): Promise<number> {
    const response = await sendCommandAndRead(this.connection, `meas${channel}:tint?`);
    return parseFloat(response);
  }

  async measurePhase(channel: 1 | 2 = 1): Promise<number> {
    const response = await sendCommandAndRead(this.connection, `meas${channel}:phas?`);
    return parseFloat(response);
  }

  async measureCount(channel: 1 | 2 = 1): Promise<number> {
    const response = await sendCommandAndRead(this.connection, `meas${channel}:coun?`);
    return parseFloat(response);
  }

  async measureTotalCount(channel: 1 | 2 = 1): Promise<number> {
    const response = await sendCommandAndRead(this.connection, `meas${channel}:tcou?`);
    return parseFloat(response);
  }

  async measureLevel(channel: 1 | 2 = 1): Promise<number> {
    const response = await sendCommandAndRead(this.connection, `meas${channel}:level?`);
    return parseFloat(response);
  }

  // Configuration commands
  async configureFrequency(channel: 1 | 2 = 1): Promise<void> {
    await sendCommand(this.connection, `conf${channel}:freq`);
  }

  async configurePeriod(channel: 1 | 2 = 1): Promise<void> {
    await sendCommand(this.connection, `conf${channel}:per`);
  }

  async configureTimeInterval(channel: 1 | 2 = 1): Promise<void> {
    await sendCommand(this.connection, `conf${channel}:tint`);
  }

  async configurePhase(channel: 1 | 2 = 1): Promise<void> {
    await sendCommand(this.connection, `conf${channel}:phas`);
  }

  // Input configuration
  async setInputSource(channel: 1 | 2, source: InputSource): Promise<void> {
    await sendCommand(this.connection, `inp${channel}:sour ${source}`);
  }

  async getInputSource(channel: 1 | 2): Promise<InputSource> {
    const response = await sendCommandAndRead(this.connection, `inp${channel}:sour?`);
    return response as InputSource;
  }

  async setGateTime(channel: 1 | 2, time: number | 'ext'): Promise<void> {
    await sendCommand(this.connection, `inp${channel}:gate ${time}`);
  }

  async getGateTime(channel: 1 | 2): Promise<number | 'ext'> {
    const response = await sendCommandAndRead(this.connection, `inp${channel}:gate?`);
    return response === 'ext' ? 'ext' : parseFloat(response);
  }

  async setTriggerLevel(channel: 1 | 2, level: number | 'auto'): Promise<void> {
    if (level === 'auto') {
      await sendCommand(this.connection, `inp${channel}:lev:auto`);
    } else {
      await sendCommand(this.connection, `inp${channel}:lev ${level}`);
    }
  }

  async getTriggerLevel(channel: 1 | 2): Promise<number> {
    const response = await sendCommandAndRead(this.connection, `inp${channel}:lev?`);
    return parseFloat(response);
  }

  async setTriggerSlope(channel: 1 | 2, slope: TriggerSlope): Promise<void> {
    await sendCommand(this.connection, `inp${channel}:slop ${slope}`);
  }

  async getTriggerSlope(channel: 1 | 2): Promise<TriggerSlope> {
    const response = await sendCommandAndRead(this.connection, `inp${channel}:slop?`);
    return response as TriggerSlope;
  }

  async setInputImpedance(channel: 1 | 2, impedance: Impedance): Promise<void> {
    await sendCommand(this.connection, `inp${channel}:imp ${impedance}`);
  }

  async getInputImpedance(channel: 1 | 2): Promise<Impedance> {
    const response = await sendCommandAndRead(this.connection, `inp${channel}:imp?`);
    return response as Impedance;
  }

  async setPrescaler(channel: 1 | 2, prescaler: Prescaler): Promise<void> {
    await sendCommand(this.connection, `inp${channel}:presc ${prescaler}`);
  }

  async getPrescaler(channel: 1 | 2): Promise<Prescaler> {
    const response = await sendCommandAndRead(this.connection, `inp${channel}:presc?`);
    return response as Prescaler;
  }

  // Sampling
  async setSampleCount(channel: 1 | 2, count: number): Promise<void> {
    await sendCommand(this.connection, `samp${channel}:coun ${count}`);
  }

  async getSampleCount(channel: 1 | 2): Promise<number> {
    const response = await sendCommandAndRead(this.connection, `samp${channel}:coun?`);
    return parseInt(response, 10);
  }

  async initiate(channel?: 1 | 2): Promise<void> {
    if (channel) {
      await sendCommand(this.connection, `init${channel}`);
    } else {
      await sendCommand(this.connection, 'init');
    }
  }

  async fetch(channel?: 1 | 2): Promise<number> {
    const cmd = channel ? `fetch${channel}?` : 'fetch?';
    const response = await sendCommandAndRead(this.connection, cmd);
    return parseFloat(response);
  }

  async readData(channel: 1 | 2, count?: number): Promise<number[]> {
    const cmd = count ? `r${channel}? ${count}` : `r${channel}?`;
    const response = await sendCommandAndRead(this.connection, cmd);
    return response.split(',').map((v) => parseFloat(v.trim())).filter((v) => !isNaN(v));
  }

  // Buffer
  async getDataPointCount(channel: 1 | 2): Promise<number> {
    const response = await sendCommandAndRead(this.connection, `data${channel}:poin?`);
    return parseInt(response, 10);
  }

  // Statistics
  async getAverage(channel: 1 | 2): Promise<number> {
    const response = await sendCommandAndRead(this.connection, `calc${channel}:aver:aver?`);
    return parseFloat(response);
  }

  async getMin(channel: 1 | 2): Promise<number> {
    const response = await sendCommandAndRead(this.connection, `calc${channel}:aver:min?`);
    return parseFloat(response);
  }

  async getMax(channel: 1 | 2): Promise<number> {
    const response = await sendCommandAndRead(this.connection, `calc${channel}:aver:max?`);
    return parseFloat(response);
  }

  async getStdDev(channel: 1 | 2): Promise<number> {
    const response = await sendCommandAndRead(this.connection, `calc${channel}:aver:sdev?`);
    return parseFloat(response);
  }

  // Timebase / GPS
  async getTimebaseState(): Promise<string> {
    return sendCommandAndRead(this.connection, 'tbas:state?');
  }

  async setTimebaseLock(mode: 'gps' | 'int' | 'ext'): Promise<void> {
    await sendCommand(this.connection, `tbas:conf:lock ${mode}`);
  }

  async getTimebaseLock(): Promise<string> {
    return sendCommandAndRead(this.connection, 'tbas:conf:lock?');
  }

  async getUtcTime(): Promise<string> {
    return sendCommandAndRead(this.connection, 'sys:time?');
  }

  async getUtcDate(): Promise<string> {
    return sendCommandAndRead(this.connection, 'sys:date?');
  }

  // Output configuration
  async setOutputMode(channel: 1 | 2, mode: string): Promise<void> {
    await sendCommand(this.connection, `sour${channel}:mode ${mode}`);
  }

  async setOutputFrequency(channel: 1 | 2, freq: number): Promise<void> {
    await sendCommand(this.connection, `sour${channel}:freq ${freq}`);
  }

  // System
  async reset(): Promise<void> {
    await sendCommand(this.connection, '*RST');
  }

  async abort(): Promise<void> {
    await sendCommand(this.connection, 'abort');
  }
}
