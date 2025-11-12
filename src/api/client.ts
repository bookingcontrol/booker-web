const API_BASE = '/api/v1';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  password: string;
  email?: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
}

export interface RegisterResponse {
  message: string;
  username: string;
}

export interface Venue {
  id: string;
  name: string;
  address: string;
  phone?: string;
  email?: string;
}

export interface Room {
  id: string;
  venue_id: string;
  name: string;
  created_at?: number;
  updated_at?: number;
}

export interface Table {
  id: string;
  room_id: string;
  name: string;
  capacity: number;
  can_merge: boolean;
  zone?: string;
  created_at?: number;
  updated_at?: number;
}

export interface Booking {
  id: string;
  venue_id: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  party_size: number;
  booking_date?: string; // Legacy field, use slot.date instead
  booking_time?: string; // Legacy field, use slot.start_time instead
  slot?: {
    date: string; // YYYY-MM-DD
    start_time: string; // HH:MM
    duration_minutes?: number;
  };
  status: 'pending' | 'held' | 'confirmed' | 'seated' | 'finished' | 'cancelled' | 'no_show' | 'expired' | 'rejected';
  comment?: string;
  notes?: string;
}

export interface CreateBookingRequest {
  venue_id: string;
  table: {
    venue_id: string;
    room_id: string;
    table_id: string;
  };
  slot: {
    date: string;
    start_time: string;
    duration_minutes: number;
  };
  party_size: number;
  customer_name: string;
  customer_phone: string;
  comment?: string;
  idempotency_key?: string;
}

class ApiClient {
  private token: string | null = null;

  setToken(token: string) {
    this.token = token;
    localStorage.setItem('auth_token', token);
  }

  getToken(): string | null {
    if (!this.token) {
      this.token = localStorage.getItem('auth_token');
    }
    return this.token;
  }

  clearToken() {
    this.token = null;
    localStorage.removeItem('auth_token');
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = this.getToken();
    const method = options.method || 'GET';
    const url = `${API_BASE}${endpoint}`;
    
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    // Add authorization header if token exists
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    // Log request details
    const requestData: any = {
      method,
      url,
      endpoint,
    };

    // Log request body for POST/PUT/PATCH requests
    if (options.body && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
      try {
        const bodyData = JSON.parse(options.body as string);
        console.log(`[API Request] ${method} ${endpoint}`, {
          url,
          body: JSON.stringify(bodyData, null, 2), // Pretty print JSON
          bodyParsed: bodyData,
          hasAuth: !!token,
        });
      } catch {
        console.log(`[API Request] ${method} ${endpoint}`, {
          url,
          body: options.body,
          hasAuth: !!token,
        });
      }
    } else {
      console.log(`[API Request] ${method} ${endpoint}`, {
        url,
        hasAuth: !!token,
      });
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      // Log response status
      console.log(`[API Response] ${method} ${endpoint}`, {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok,
      });

      if (!response.ok) {
        // Handle 401 - unauthorized, clear token
        if (response.status === 401) {
          console.error(`[API Error] Unauthorized (401) - ${method} ${endpoint}`);
          this.clearToken();
          throw new Error('Необходима авторизация. Пожалуйста, войдите в систему.');
        }

        let errorMessage = `HTTP ${response.status}`;
        let errorData: any = null;
        
        try {
          const error = await response.json();
          errorData = error;
          errorMessage = error.error || error.message || errorMessage;
          
          // Transform common error messages to user-friendly Russian
          errorMessage = this.translateError(errorMessage);
        } catch {
          // If response is not JSON, use status text
          errorMessage = response.statusText || errorMessage;
        }

        console.error(`[API Error] ${method} ${endpoint}`, {
          status: response.status,
          statusText: response.statusText,
          error: errorMessage,
          errorData: JSON.stringify(errorData, null, 2),
          fullError: errorData,
        });

        throw new Error(errorMessage);
      }

      // Handle empty responses
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const text = await response.text();
        if (!text) {
          console.log(`[API Response] ${method} ${endpoint} - Empty response`);
          return {} as T;
        }
        const data = JSON.parse(text);
        
        // Log response data (limit size for large responses)
        const logData = this.sanitizeForLogging(data);
        console.log(`[API Response] ${method} ${endpoint} - Success`, {
          status: response.status,
          dataSize: text.length,
          dataPreview: logData,
        });
        
        return data;
      }

      console.log(`[API Response] ${method} ${endpoint} - Non-JSON response`, {
        status: response.status,
        contentType,
      });

      return {} as T;
    } catch (error) {
      console.error(`[API Exception] ${method} ${endpoint}`, {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      throw error;
    }
  }

  // Translate common error messages to user-friendly Russian
  private translateError(errorMessage: string): string {
    const errorTranslations: Record<string, string> = {
      'slot already held': 'Этот стол уже забронирован на выбранное время. Пожалуйста, выберите другое время или другой стол.',
      'slot already booked': 'Этот стол уже забронирован на выбранное время. Пожалуйста, выберите другое время или другой стол.',
      'table not available': 'Стол недоступен на выбранное время. Пожалуйста, выберите другое время или другой стол.',
      'unauthorized': 'Необходима авторизация. Пожалуйста, войдите в систему.',
      'forbidden': 'Доступ запрещен.',
      'not found': 'Запрашиваемый ресурс не найден.',
      'internal server error': 'Внутренняя ошибка сервера. Пожалуйста, попробуйте позже.',
      'bad request': 'Неверный запрос. Проверьте введенные данные.',
    };

    // Check for partial matches (case insensitive)
    const lowerError = errorMessage.toLowerCase();
    for (const [key, translation] of Object.entries(errorTranslations)) {
      if (lowerError.includes(key.toLowerCase())) {
        return translation;
      }
    }

    // Check for RPC error format: "rpc error: code = Unknown desc = ..."
    const rpcMatch = errorMessage.match(/rpc error:.*desc\s*=\s*(.+)/i);
    if (rpcMatch) {
      const rpcDesc = rpcMatch[1].trim();
      for (const [key, translation] of Object.entries(errorTranslations)) {
        if (rpcDesc.toLowerCase().includes(key.toLowerCase())) {
          return translation;
        }
      }
      return rpcDesc; // Return the description if no translation found
    }

    return errorMessage;
  }

  // Helper method to sanitize data for logging (limit size, remove sensitive data)
  private sanitizeForLogging(data: any, maxDepth: number = 3, currentDepth: number = 0): any {
    if (currentDepth >= maxDepth) {
      return '[Max depth reached]';
    }

    if (data === null || data === undefined) {
      return data;
    }

    if (Array.isArray(data)) {
      // Limit array size for logging
      const preview = data.slice(0, 5);
      return preview.map(item => this.sanitizeForLogging(item, maxDepth, currentDepth + 1))
        .concat(data.length > 5 ? [`... and ${data.length - 5} more items`] : []);
    }

    if (typeof data === 'object') {
      const sanitized: any = {};
      const keys = Object.keys(data);
      // Limit object keys for logging
      const previewKeys = keys.slice(0, 10);
      
      for (const key of previewKeys) {
        // Skip sensitive data
        if (key.toLowerCase().includes('password') || 
            key.toLowerCase().includes('token') ||
            key.toLowerCase().includes('secret')) {
          sanitized[key] = '[REDACTED]';
        } else {
          sanitized[key] = this.sanitizeForLogging(data[key], maxDepth, currentDepth + 1);
        }
      }
      
      if (keys.length > 10) {
        sanitized['...'] = `and ${keys.length - 10} more keys`;
      }
      
      return sanitized;
    }

    // For strings, limit length
    if (typeof data === 'string' && data.length > 200) {
      return data.substring(0, 200) + '...';
    }

    return data;
  }

  // Auth
  async register(credentials: RegisterRequest): Promise<RegisterResponse> {
    return this.request<RegisterResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  }

  async login(credentials: LoginRequest): Promise<LoginResponse> {
    const response = await this.request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    this.setToken(response.access_token);
    return response;
  }

  async refreshToken(refreshToken: string): Promise<LoginResponse> {
    const response = await this.request<LoginResponse>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    this.setToken(response.access_token);
    return response;
  }

  // Venues
  async getVenues(): Promise<Venue[]> {
    const response = await this.request<any>('/venues');
    // Handle protobuf response structure - venues might be in a field
    if (Array.isArray(response)) {
      return response;
    }
    if (response.venues && Array.isArray(response.venues)) {
      return response.venues;
    }
    return [];
  }

  async getVenue(id: string): Promise<Venue> {
    return this.request<Venue>(`/venues/${id}`);
  }

  async createVenue(venue: Omit<Venue, 'id'>): Promise<Venue> {
    return this.request<Venue>('/venues', {
      method: 'POST',
      body: JSON.stringify(venue),
    });
  }

  async updateVenue(id: string, venue: Partial<Venue>): Promise<Venue> {
    return this.request<Venue>(`/venues/${id}`, {
      method: 'PUT',
      body: JSON.stringify(venue),
    });
  }

  async deleteVenue(id: string): Promise<void> {
    await this.request<{ success?: boolean }>(`/venues/${id}`, {
      method: 'DELETE',
    });
  }

  // Rooms
  async getRooms(venueId: string): Promise<Room[]> {
    const response = await this.request<any>(`/venues/${venueId}/rooms`);
    if (Array.isArray(response)) {
      return response;
    }
    if (response.rooms && Array.isArray(response.rooms)) {
      return response.rooms;
    }
    return [];
  }

  async getRoom(id: string): Promise<Room> {
    return this.request<Room>(`/rooms/${id}`);
  }

  async createRoom(venueId: string, name: string): Promise<Room> {
    return this.request<Room>(`/venues/${venueId}/rooms`, {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  }

  async updateRoom(id: string, name: string): Promise<Room> {
    return this.request<Room>(`/rooms/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name }),
    });
  }

  async deleteRoom(id: string): Promise<void> {
    await this.request<{ success?: boolean }>(`/rooms/${id}`, {
      method: 'DELETE',
    });
  }

  // Tables
  async getTables(roomId: string): Promise<Table[]> {
    const response = await this.request<any>(`/rooms/${roomId}/tables`);
    if (Array.isArray(response)) {
      return response;
    }
    if (response.tables && Array.isArray(response.tables)) {
      return response.tables;
    }
    return [];
  }

  async getTable(id: string): Promise<Table> {
    return this.request<Table>(`/tables/${id}`);
  }

  async createTable(roomId: string, table: Omit<Table, 'id' | 'room_id' | 'created_at' | 'updated_at'>): Promise<Table> {
    return this.request<Table>(`/rooms/${roomId}/tables`, {
      method: 'POST',
      body: JSON.stringify(table),
    });
  }

  async updateTable(id: string, table: Partial<Omit<Table, 'id' | 'room_id' | 'created_at' | 'updated_at'>>): Promise<Table> {
    // Ensure can_merge is included if provided
    const updateData: any = { ...table };
    if ('can_merge' in table) {
      updateData.can_merge = table.can_merge;
    }
    return this.request<Table>(`/tables/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updateData),
    });
  }

  async deleteTable(id: string): Promise<void> {
    await this.request<{ success?: boolean }>(`/tables/${id}`, {
      method: 'DELETE',
    });
  }

  // Bookings
  async getBookings(): Promise<Booking[]> {
    const response = await this.request<any>('/bookings');
    // Handle protobuf response structure - bookings might be in a field
    let bookings: any[] = [];
    if (Array.isArray(response)) {
      bookings = response;
    } else if (response.bookings && Array.isArray(response.bookings)) {
      bookings = response.bookings;
    }
    
    // Transform protobuf structure to match our interface
    return bookings.map((b: any) => ({
      ...b,
      booking_date: b.slot?.date || b.booking_date,
      booking_time: b.slot?.start_time || b.booking_time,
    }));
  }

  async getBooking(id: string): Promise<Booking> {
    return this.request<Booking>(`/bookings/${id}`);
  }

  async createBooking(booking: CreateBookingRequest): Promise<Booking> {
    return this.request<Booking>('/bookings', {
      method: 'POST',
      body: JSON.stringify(booking),
    });
  }

  async confirmBooking(id: string): Promise<Booking> {
    return this.request<Booking>(`/bookings/${id}/confirm`, {
      method: 'POST',
    });
  }

  async cancelBooking(id: string): Promise<Booking> {
    return this.request<Booking>(`/bookings/${id}/cancel`, {
      method: 'POST',
    });
  }

  async markSeated(id: string): Promise<Booking> {
    return this.request<Booking>(`/bookings/${id}/seat`, {
      method: 'POST',
    });
  }

  async markFinished(id: string): Promise<Booking> {
    return this.request<Booking>(`/bookings/${id}/finish`, {
      method: 'POST',
    });
  }
}

export const apiClient = new ApiClient();

