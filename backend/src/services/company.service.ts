import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

export interface CreateCompanyData {
  name: string;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  phone_number?: string;
  ghl_location_id: string;
  location_url?: string;
  default_date_range?: string;
}

export interface UpdateCompanyData {
  name?: string;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  phone_number?: string;
  status?: 'active' | 'suspended' | 'inactive' | 'cancelled';
  location_url?: string;
  default_date_range?: string;
}

export class CompanyService {
  async getAllCompanies() {
    const { data, error } = await supabase
      .from('companies')
      .select('*')
      .order('name');

    if (error) {
      throw new Error('Failed to fetch companies');
    }

    return data;
  }

  async getCompaniesByUser(userId: string) {
    const { data, error } = await supabase
      .from('users_companies')
      .select(`
        company_id,
        companies (*)
      `)
      .eq('user_id', userId);

    if (error) {
      throw new Error('Failed to fetch user companies');
    }

    return data.map((uc: any) => uc.companies);
  }

  async getCompanyById(companyId: string) {
    const { data, error} = await supabase
      .from('companies')
      .select('*')
      .eq('id', companyId)
      .single();

    if (error || !data) {
      throw new Error('Company not found');
    }

    return data;
  }

  async createCompany(companyData: CreateCompanyData) {
    const { data, error } = await supabase
      .from('companies')
      .insert(companyData)
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Company with this GHL location ID already exists');
      }
      throw new Error('Failed to create company');
    }

    return data;
  }

  async updateCompany(companyId: string, updates: UpdateCompanyData) {
    const { data, error } = await supabase
      .from('companies')
      .update(updates)
      .eq('id', companyId)
      .select()
      .single();

    if (error) {
      throw new Error('Failed to update company');
    }

    return data;
  }

  async deleteCompany(companyId: string) {
    const { error } = await supabase
      .from('companies')
      .delete()
      .eq('id', companyId);

    if (error) {
      throw new Error('Failed to delete company');
    }

    return { success: true };
  }

  async getUsersForCompany(companyId: string) {
    const { data, error } = await supabase
      .from('users_companies')
      .select(`
        user_id,
        users (
          id,
          email,
          name,
          role,
          created_at
        )
      `)
      .eq('company_id', companyId);

    if (error) {
      throw new Error('Failed to fetch company users');
    }

    return data.map((uc: any) => uc.users);
  }
}
