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

// TinyGTC USB Vendor/Product IDs
export const tinyGTC = { usbVendorId: 0x0483, usbProductId: 0x5740 };

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export interface SerialConnection {
  port: SerialPort;
  reader: ReadableStreamDefaultReader<Uint8Array> | null;
  writer: WritableStreamDefaultWriter<Uint8Array> | null;
}

export async function connectToDevice(): Promise<SerialConnection> {
  const port = await navigator.serial.requestPort({ filters: [tinyGTC] });

  await port.open({
    baudRate: 115200,
    dataBits: 8,
    parity: 'none',
    stopBits: 1,
    flowControl: 'none',
  });

  return {
    port,
    reader: null,
    writer: null,
  };
}

export async function disconnectDevice(connection: SerialConnection): Promise<void> {
  if (connection.reader) {
    await connection.reader.cancel();
    connection.reader.releaseLock();
    connection.reader = null;
  }

  if (connection.writer) {
    connection.writer.releaseLock();
    connection.writer = null;
  }

  if (connection.port) {
    await connection.port.close();
  }
}

export async function sendCommand(connection: SerialConnection, command: string): Promise<void> {
  const writer = connection.port.writable?.getWriter();
  if (!writer) throw new Error('Port not writable');

  try {
    await writer.write(textEncoder.encode(`${command}\r`));
  } finally {
    writer.releaseLock();
  }
}

export async function sendCommandAndRead(
  connection: SerialConnection,
  command: string,
  timeout: number = 2000
): Promise<string> {
  await sendCommand(connection, command);

  const reader = connection.port.readable?.getReader();
  if (!reader) throw new Error('Port not readable');

  let response = '';
  const startTime = Date.now();

  try {
    while (Date.now() - startTime < timeout) {
      const { value, done } = await Promise.race([
        reader.read(),
        new Promise<{ value: undefined; done: true }>((resolve) =>
          setTimeout(() => resolve({ value: undefined, done: true }), timeout)
        )
      ]);

      if (done || !value) break;

      response += textDecoder.decode(value);

      // Check for complete response (ends with \r\n)
      if (response.includes('\r\n')) {
        break;
      }
    }
  } finally {
    reader.releaseLock();
  }

  return response.trim();
}

// Continuous reading for streaming data
export function createDataReader(
  connection: SerialConnection,
  onData: (data: string) => void,
  onError: (error: Error) => void
): () => void {
  let running = true;
  let buffer = '';

  const readLoop = async () => {
    const reader = connection.port.readable?.getReader();
    if (!reader) {
      onError(new Error('Port not readable'));
      return;
    }

    connection.reader = reader;

    try {
      while (running) {
        const { value, done } = await reader.read();

        if (done) break;

        if (value) {
          buffer += textDecoder.decode(value);

          // Process complete lines
          const lines = buffer.split('\r\n');
          buffer = lines.pop() || ''; // Keep incomplete line in buffer

          for (const line of lines) {
            if (line.trim()) {
              onData(line.trim());
            }
          }
        }
      }
    } catch (error) {
      if (running) {
        onError(error as Error);
      }
    } finally {
      reader.releaseLock();
      connection.reader = null;
    }
  };

  readLoop();

  // Return cleanup function
  return () => {
    running = false;
  };
}
