import bcrypt from 'bcrypt';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

export interface UpdateUserData {
  name?: string;
  email?: string;
  password?: string;
}

export class UserService {
  async getAllUsers() {
    const { data, error } = await supabase
      .from('users')
      .select('id, email, name, role, created_at, updated_at')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error('Failed to fetch users');
    }

    return data;
  }

  async getUserById(userId: string) {
    const { data, error } = await supabase
      .from('users')
      .select('id, email, name, role, created_at, updated_at')
      .eq('id', userId)
      .single();

    if (error || !data) {
      throw new Error('User not found');
    }

    return data;
  }

  async updateUser(userId: string, updates: UpdateUserData) {
    const updateData: any = {};

    if (updates.name) updateData.name = updates.name;
    if (updates.email) updateData.email = updates.email;

    // Hash password if provided
    if (updates.password) {
      const saltRounds = 10;
      updateData.password_hash = await bcrypt.hash(updates.password, saltRounds);
    }

    const { data, error } = await supabase
      .from('users')
      .update(updateData)
      .eq('id', userId)
      .select('id, email, name, role, created_at, updated_at')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Email already in use');
      }
      throw new Error('Failed to update user');
    }

    return data;
  }

  async deleteUser(userId: string) {
    const { error } = await supabase
      .from('users')
      .delete()
      .eq('id', userId);

    if (error) {
      throw new Error('Failed to delete user');
    }

    return { success: true };
  }

  async assignUserToCompany(userId: string, companyId: string) {
    const { data, error } = await supabase
      .from('users_companies')
      .insert({
        user_id: userId,
        company_id: companyId,
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('User already assigned to this company');
      }
      throw new Error('Failed to assign user to company');
    }

    return data;
  }

  async removeUserFromCompany(userId: string, companyId: string) {
    const { error } = await supabase
      .from('users_companies')
      .delete()
      .eq('user_id', userId)
      .eq('company_id', companyId);

    if (error) {
      throw new Error('Failed to remove user from company');
    }

    return { success: true };
  }

  async getUserCompanies(userId: string) {
    const { data, error } = await supabase
      .from('users_companies')
      .select(`
        company_id,
        companies (
          id,
          name,
          status,
          default_date_range
        )
      `)
      .eq('user_id', userId);

    if (error) {
      throw new Error('Failed to fetch user companies');
    }

    return data.map((uc: any) => uc.companies);
  }
}
