import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export interface Employee {
  id?: string;
  emp_code: string;
  name: string;
  location: string;
  contact_detail?: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

/**
 * Default authorized Wakefit store employees provided for store staff verification.
 * Preloaded as resilient offline fallback and seeded into Supabase.
 */
export const DEFAULT_EMPLOYEES: Employee[] = [
  {
    emp_code: '2540',
    name: 'Chethan Shivappa',
    location: 'Marathahalli',
    contact_detail: '',
    is_active: true
  },
  {
    emp_code: '2747',
    name: 'Mohammed Rahmath',
    location: 'Marathahalli',
    contact_detail: '',
    is_active: true
  },
  {
    emp_code: '4791',
    name: 'Akhil S Kumar',
    location: 'Marathahalli',
    contact_detail: '',
    is_active: true
  },
  {
    emp_code: '3201',
    name: 'Martin Mac Milan',
    location: 'Marathahalli',
    contact_detail: '',
    is_active: true
  },
  {
    emp_code: '5229',
    name: 'Jeevan Sangma',
    location: 'Marathahalli',
    contact_detail: '',
    is_active: true
  },
  {
    emp_code: '5788',
    name: 'Avula Venkatesh',
    location: 'Marathahalli',
    contact_detail: '',
    is_active: true
  },
  {
    emp_code: '2211',
    name: 'Anmol Bharadwaj',
    location: 'Marathahalli',
    contact_detail: '',
    is_active: true
  },
  {
    emp_code: '4710',
    name: 'Ankit Agrawal',
    location: 'Marathahalli',
    contact_detail: '',
    is_active: true
  },
  {
    emp_code: '9999',
    name: 'Master',
    location: 'Master',
    contact_detail: '',
    is_active: true
  }
];

const LOCAL_STORAGE_KEY = 'wakefit_custom_employees';

class EmployeeServiceClass {
  private _cachedEmployees: Employee[] = [...DEFAULT_EMPLOYEES];
  private _initialized = false;

  constructor() {
    this._loadLocalCache();
  }

  private _loadLocalCache() {
    if (typeof window === 'undefined') return;
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (stored) {
        const custom: Employee[] = JSON.parse(stored);
        this._mergeEmployees(custom);
      }
    } catch {}
  }

  private _mergeEmployees(incoming: Employee[]) {
    const map = new Map<string, Employee>();
    // 1. Defaults
    DEFAULT_EMPLOYEES.forEach((emp) => map.set(emp.emp_code.toLowerCase(), { ...emp }));
    // 2. Incoming
    incoming.forEach((emp) => {
      const key = emp.emp_code.toLowerCase();
      map.set(key, { ...map.get(key), ...emp });
    });
    this._cachedEmployees = Array.from(map.values());
  }

  private _saveLocalCache() {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(this._cachedEmployees));
    } catch {}
  }

  /**
   * Synchronous getter for immediate render without UI flicker
   */
  public getEmployeesSync(): Employee[] {
    return [...this._cachedEmployees];
  }

  /**
   * Synchronous lookup by employee code (case-insensitive)
   */
  public getEmployeeByCodeSync(code?: string | null): Employee | null {
    if (!code) return null;
    const clean = code.trim().toLowerCase();
    return this._cachedEmployees.find((e) => e.emp_code.toLowerCase() === clean) || null;
  }

  /**
   * Fetches full employee roster from Supabase with fallback to local defaults.
   */
  public async getAllEmployees(): Promise<Employee[]> {
    this._loadLocalCache();

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('employees')
          .select('*')
          .order('name', { ascending: true });

        if (!error && data && data.length > 0) {
          this._mergeEmployees(data);
          this._saveLocalCache();
          this._initialized = true;
          return [...this._cachedEmployees];
        }
      } catch {
        // Fall through to local cache if remote table is not yet created
      }
    }

    this._initialized = true;
    return [...this._cachedEmployees];
  }

  /**
   * Validates employee code.
   * If code is wrong, returns valid: false.
   */
  public async validateEmployeeCode(code: string): Promise<{ valid: boolean; employee?: Employee; error?: string }> {
    const clean = code.trim().toLowerCase();
    if (!clean) {
      return { valid: false, error: 'Please enter an Employee Code.' };
    }

    // 1. Check local in-memory cache first
    let match = this._cachedEmployees.find(
      (e) => e.emp_code.toLowerCase() === clean && e.is_active !== false
    );

    // 2. If not found and remote DB is configured, check Supabase directly
    if (!match && isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('employees')
          .select('*')
          .eq('emp_code', clean)
          .eq('is_active', true)
          .maybeSingle();

        if (!error && data) {
          match = data;
          this._cachedEmployees.push(data);
          this._saveLocalCache();
        }
      } catch {}
    }

    if (!match) {
      return {
        valid: false,
        error: `Employee Code "${code}" is invalid. Please enter an authorized Wakefit Staff Code.`
      };
    }

    return { valid: true, employee: match };
  }

  /**
   * Add new employee credential from Admin portal
   */
  public async addEmployee(emp: {
    emp_code: string;
    name: string;
    location: string;
    contact_detail?: string;
    is_active?: boolean;
  }): Promise<Employee> {
    const cleanCode = emp.emp_code.trim();
    const cleanName = emp.name.trim();
    const cleanLoc = emp.location.trim() || 'Marathahalli';

    if (!cleanCode || !cleanName) {
      throw new Error('Employee Code and Full Name are required.');
    }

    const exists = this._cachedEmployees.some(
      (e) => e.emp_code.toLowerCase() === cleanCode.toLowerCase()
    );
    if (exists) {
      throw new Error(`Employee Code "${cleanCode}" already exists.`);
    }

    const newEmp: Employee = {
      emp_code: cleanCode,
      name: cleanName,
      location: cleanLoc,
      contact_detail: (emp.contact_detail || '').trim(),
      is_active: emp.is_active ?? true,
      created_at: new Date().toISOString()
    };

    // Save locally
    this._cachedEmployees.unshift(newEmp);
    this._saveLocalCache();

    // Persist to Supabase if available
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('employees')
          .insert([newEmp])
          .select()
          .single();

        if (!error && data) {
          const idx = this._cachedEmployees.findIndex((e) => e.emp_code === cleanCode);
          if (idx >= 0) this._cachedEmployees[idx] = data;
          this._saveLocalCache();
          return data;
        }
      } catch {}
    }

    return newEmp;
  }

  /**
   * Update existing employee details (including employee code)
   */
  public async updateEmployee(
    empCode: string,
    updates: Partial<Employee>
  ): Promise<Employee> {
    const cleanOldCode = empCode.trim();
    const idx = this._cachedEmployees.findIndex(
      (e) => e.emp_code.toLowerCase() === cleanOldCode.toLowerCase()
    );
    if (idx < 0) {
      throw new Error(`Employee code "${cleanOldCode}" not found.`);
    }

    const cleanNewCode = updates.emp_code ? updates.emp_code.trim() : cleanOldCode;
    if (!cleanNewCode) {
      throw new Error('Employee code cannot be empty.');
    }

    // Check for duplicate code if code was altered
    if (cleanNewCode.toLowerCase() !== cleanOldCode.toLowerCase()) {
      const existing = this._cachedEmployees.find(
        (e) => e.emp_code.toLowerCase() === cleanNewCode.toLowerCase()
      );
      if (existing) {
        throw new Error(
          `Employee code "${cleanNewCode}" already exists for ${existing.name} (${existing.location}).`
        );
      }
    }

    const updated: Employee = {
      ...this._cachedEmployees[idx],
      ...updates,
      emp_code: cleanNewCode,
      name: updates.name !== undefined ? updates.name.trim() : this._cachedEmployees[idx].name,
      location: updates.location !== undefined ? updates.location.trim() : this._cachedEmployees[idx].location,
      contact_detail: updates.contact_detail !== undefined ? updates.contact_detail.trim() : this._cachedEmployees[idx].contact_detail,
      is_active: updates.is_active !== undefined ? updates.is_active : this._cachedEmployees[idx].is_active,
      updated_at: new Date().toISOString()
    };
    this._cachedEmployees[idx] = updated;
    this._saveLocalCache();

    // If local active auth used old code, update it to the new code
    if (typeof window !== 'undefined') {
      try {
        const curEmpCode = localStorage.getItem('wakefit_auth_emp_code');
        if (curEmpCode && curEmpCode.toLowerCase() === cleanOldCode.toLowerCase()) {
          localStorage.setItem('wakefit_auth_emp_code', cleanNewCode);
          if (updated.name) localStorage.setItem('wakefit_auth_emp_name', updated.name);
          if (updated.location) localStorage.setItem('wakefit_auth_emp_location', updated.location);
        }
      } catch {}
    }

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('employees')
          .update({
            emp_code: cleanNewCode,
            name: updated.name,
            location: updated.location,
            contact_detail: updated.contact_detail,
            is_active: updated.is_active,
            updated_at: updated.updated_at
          })
          .eq('emp_code', cleanOldCode)
          .select()
          .single();

        if (!error && data) {
          this._cachedEmployees[idx] = data;
          this._saveLocalCache();

          // Sync customer sessions that referenced the previous employee code
          if (cleanNewCode.toLowerCase() !== cleanOldCode.toLowerCase()) {
            try {
              await supabase
                .from('customer_sessions')
                .update({
                  employee_code: cleanNewCode,
                  employee_name: updated.name,
                  employee_location: updated.location
                })
                .eq('employee_code', cleanOldCode);
            } catch {}
          }

          return data;
        }
      } catch {}
    }

    return updated;
  }

  /**
   * Deactivate or Delete employee
   */
  public async deleteEmployee(empCode: string): Promise<boolean> {
    this._cachedEmployees = this._cachedEmployees.filter(
      (e) => e.emp_code.toLowerCase() !== empCode.toLowerCase()
    );
    this._saveLocalCache();

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('employees').delete().eq('emp_code', empCode);
      } catch {}
    }

    return true;
  }
}

export const employeeService = new EmployeeServiceClass();
