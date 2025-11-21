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

import React from 'react';
import TextField from '@mui/material/TextField';

interface NumberInputProps {
  value: number;
  onChange: (event: React.ChangeEvent<HTMLInputElement>, value: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  label?: string;
  size?: 'small' | 'medium';
}

const NumberInput: React.FC<NumberInputProps> = ({
  value,
  onChange,
  min,
  max,
  step = 1,
  disabled = false,
  label,
  size = 'small',
}) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const numValue = parseFloat(e.target.value);
    onChange(e, isNaN(numValue) ? null : numValue);
  };

  return (
    <TextField
      type="number"
      value={value}
      onChange={handleChange}
      disabled={disabled}
      label={label}
      size={size}
      slotProps={{
        htmlInput: {
          min,
          max,
          step,
        },
      }}
      sx={{ width: '150px', marginRight: '15px' }}
    />
  );
};

export default NumberInput;
