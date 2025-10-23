import bcrypt from 'bcrypt';
import { createClient } from '@supabase/supabase-js';
import { generateToken } from '../utils/jwt.utils.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
  role: 'company_admin' | 'user';
  companyId?: string;
}

export class AuthService {
  async login(credentials: LoginCredentials) {
    const { email, password } = credentials;

    // Get user from database
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (error || !user) {
      throw new Error('Invalid email or password');
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);

    if (!isValidPassword) {
      throw new Error('Invalid email or password');
    }

    // Generate JWT token
    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    // Return user info (without password hash) and token
    const { password_hash, ...userWithoutPassword } = user;

    return {
      user: userWithoutPassword,
      token,
    };
  }

  async register(data: RegisterData) {
    const { email, password, name, role, companyId } = data;

    // Check if user already exists
    const { data: existingUser } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .single();

    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    // Hash password
    const saltRounds = 10;
    const password_hash = await bcrypt.hash(password, saltRounds);

    // Create user
    const { data: newUser, error: userError } = await supabase
      .from('users')
      .insert({
        email,
        password_hash,
        name,
        role,
      })
      .select()
      .single();

    if (userError || !newUser) {
      throw new Error('Failed to create user');
    }

    // If companyId provided, create user-company relationship
    if (companyId) {
      const { error: relationError } = await supabase
        .from('users_companies')
        .insert({
          user_id: newUser.id,
          company_id: companyId,
        });

      if (relationError) {
        // Rollback: delete the user we just created
        await supabase.from('users').delete().eq('id', newUser.id);
        throw new Error('Failed to assign user to company');
      }
    }

    // Generate token
    const token = generateToken({
      userId: newUser.id,
      email: newUser.email,
      role: newUser.role,
    });

    const { password_hash: _, ...userWithoutPassword } = newUser;

    return {
      user: userWithoutPassword,
      token,
    };
  }

  async getUserById(userId: string) {
    const { data: user, error } = await supabase
      .from('users')
      .select('id, email, name, role, created_at, updated_at')
      .eq('id', userId)
      .single();

    if (error || !user) {
      throw new Error('User not found');
    }

    return user;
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
          ghl_location_id,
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
