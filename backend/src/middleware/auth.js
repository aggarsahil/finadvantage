import { verifyToken } from '@clerk/backend';
import { clerkClient } from '@clerk/clerk-sdk-node';
import { createClient } from '@supabase/supabase-js';

function getSupabase() {
  return createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

export async function clerkAuth(req, res, next) {
  try {
    const CLERK_SECRET_KEY = process.env.CLERK_SECRET_KEY;
    const CLERK_JWT_KEY = process.env.CLERK_JWT_KEY;
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({ error: 'No authorization token' });
    }

    const decoded = await verifyToken(token, { secretKey: CLERK_SECRET_KEY, jwtKey: CLERK_JWT_KEY });

    if (!decoded) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    const userId = decoded.sub;

    let email = decoded.email;
    let name = decoded.given_name ? `${decoded.given_name} ${decoded.family_name || ''}`.trim() : null;
    if (!email || !name) {
      const clerkUser = await clerkClient.users.getUser(userId);
      console.log('Clerk API user:', JSON.stringify({ id: clerkUser.id, email: clerkUser.primaryEmailAddress, firstName: clerkUser.firstName, lastName: clerkUser.lastName }));
      email = email || clerkUser.primaryEmailAddress?.emailAddress || `user_${userId}@placeholder.dev`;
      name = name || `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() || clerkUser.username || 'User';
    }

    const supabase = getSupabase();

    const { data: existingUser } = await supabase
      .from('users')
      .select('id')
      .eq('id', userId)
      .maybeSingle();

    if (!existingUser) {
      const { error: insertError } = await supabase.from('users').insert({
        id: userId,
        email: email,
        name: name,
        role: 'user',
        created_at: new Date(),
      });
      if (insertError) {
        console.error('Supabase insert error:', insertError);
      }
    }

    await supabase
      .from('users')
      .update({ last_login: new Date() })
      .eq('id', userId);

    req.user = {
      id: userId,
      email: email,
      name: name,
    };

    next();
  } catch (error) {
    console.error('Auth error:', error);
    res.status(401).json({ error: 'Authentication failed' });
  }
}

export async function checkAdmin(req, res, next) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const supabase = getSupabase();

    const { data: user, error } = await supabase
      .from('users')
      .select('role')
      .eq('id', req.user.id)
      .maybeSingle();

    if (error || !user) {
      return res.status(403).json({ error: 'User not found' });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    next();
  } catch (error) {
    console.error('Admin check error:', error);
    res.status(403).json({ error: 'Access denied' });
  }
}
