import { useState, useEffect } from 'react';

interface PhoneInputProps {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  label?: string;
  error?: string;
  style?: React.CSSProperties;
}

// Valid mobile operator codes in Russia (first 3 digits after +7)
// Common codes: 9XX (mobile) and some 8XX codes
// We validate that the code starts with 9 or 8 and has valid format
const isValidOperatorCode = (code: string): boolean => {
  if (code.length !== 3) return false;
  
  // Must start with 9 (mobile) or 8 (some operators)
  if (code[0] !== '9' && code[0] !== '8') return false;
  
  // Second digit should be 0-9
  if (!/^[0-9]$/.test(code[1])) return false;
  
  // Third digit should be 0-9
  if (!/^[0-9]$/.test(code[2])) return false;
  
  return true;
};

export default function PhoneInput({
  value,
  onChange,
  required = false,
  label,
  error,
  style,
}: PhoneInputProps) {
  const [localValue, setLocalValue] = useState('');
  const [validationError, setValidationError] = useState('');

  // Extract number part from full phone (remove +7 prefix if present)
  useEffect(() => {
    if (value) {
      // Remove +7 or 7 prefix, keep only digits
      const cleaned = value.replace(/^\+?7/, '').replace(/\D/g, '');
      setLocalValue(cleaned);
    } else {
      setLocalValue('');
    }
  }, [value]);

  const validatePhone = (phoneNumber: string): string => {
    if (!phoneNumber) {
      return required ? 'Номер телефона обязателен' : '';
    }

    // Check length (should be 10 digits)
    if (phoneNumber.length < 10) {
      return 'Введите номер полностью (10 цифр)';
    }
    
    if (phoneNumber.length > 10) {
      return 'Номер должен содержать 10 цифр';
    }

    // Check first digit (should be 9 for mobile, 8 for some operators)
    const firstDigit = phoneNumber[0];
    if (firstDigit !== '9' && firstDigit !== '8') {
      return 'Номер должен начинаться с 9 или 8';
    }

    // Check first 3 digits (operator code) - validate format when all 10 digits are entered
    if (phoneNumber.length === 10) {
      const operatorCode = phoneNumber.substring(0, 3);
      if (!isValidOperatorCode(operatorCode)) {
        return 'Неверный формат номера. Используйте корректный российский номер';
      }
    }

    return '';
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Allow only digits
    const input = e.target.value.replace(/\D/g, '');
    
    // Limit to 10 digits
    const limited = input.substring(0, 10);
    
    setLocalValue(limited);
    
    // Validate
    const validation = validatePhone(limited);
    setValidationError(validation);
    
    // Call onChange with full phone number (+7 + digits)
    const fullPhone = limited ? `+7${limited}` : '';
    onChange(fullPhone);
  };

  const displayError = error || validationError;

  return (
    <div style={style}>
      {label && (
        <label style={phoneStyles.label}>
          {label} {required && '*'}
        </label>
      )}
      <div style={phoneStyles.inputContainer}>
        <div style={phoneStyles.prefix}>+7</div>
        <input
          type="tel"
          value={localValue}
          onChange={handleChange}
          placeholder="9001234567"
          maxLength={10}
          required={required}
          style={{
            ...phoneStyles.input,
            ...(displayError ? phoneStyles.inputError : {}),
          }}
        />
      </div>
      {displayError && (
        <div style={phoneStyles.error}>{displayError}</div>
      )}
    </div>
  );
}

// Helper function to format phone for display
export function formatPhone(phone: string | undefined | null): string {
  if (!phone) return '';
  
  // Remove +7 prefix if present
  const cleaned = phone.replace(/^\+?7/, '').replace(/\D/g, '');
  
  if (cleaned.length === 10) {
    // Format as +7 (XXX) XXX-XX-XX
    return `+7 (${cleaned.substring(0, 3)}) ${cleaned.substring(3, 6)}-${cleaned.substring(6, 8)}-${cleaned.substring(8, 10)}`;
  }
  
  // If not 10 digits, return as is with +7 prefix
  return phone.startsWith('+7') ? phone : `+7${cleaned}`;
}

// Helper function to extract number part from full phone
export function extractPhoneNumber(phone: string | undefined | null): string {
  if (!phone) return '';
  return phone.replace(/^\+?7/, '').replace(/\D/g, '');
}

const phoneStyles: Record<string, React.CSSProperties> = {
  label: {
    display: 'block',
    fontSize: '0.875rem',
    fontWeight: '500',
    color: '#374151',
    marginBottom: '0.5rem',
  },
  inputContainer: {
    display: 'flex',
    alignItems: 'center',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    overflow: 'hidden',
    background: 'white',
  },
  prefix: {
    padding: '0.75rem',
    background: '#f7fafc',
    color: '#4a5568',
    fontSize: '1rem',
    fontWeight: '500',
    borderRight: '1px solid #e2e8f0',
    userSelect: 'none',
  },
  input: {
    flex: 1,
    padding: '0.75rem',
    border: 'none',
    fontSize: '1rem',
    outline: 'none',
    boxSizing: 'border-box',
  },
  inputError: {
    borderColor: '#dc2626',
  },
  error: {
    marginTop: '0.5rem',
    fontSize: '0.875rem',
    color: '#dc2626',
  },
};

