import express from 'express';
import { supabase } from '../index.js';
import { checkAdmin } from '../middleware/auth.js';

const router = express.Router();

// Apply admin check to all routes
router.use(checkAdmin);

// GET all users with reconciliation count
router.get('/users', async (req, res) => {
  try {
    const { data: users, error } = await supabase
      .from('users')
      .select(`
        id,
        email,
        name,
        role,
        created_at
      `)
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Get reconciliation count for each user
    const usersWithCounts = await Promise.all(
      users.map(async (user) => {
        const { count } = await supabase
          .from('reconciliations')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id);

        return {
          ...user,
          reconciliationCount: count || 0,
        };
      })
    );

    res.json({
      success: true,
      data: usersWithCounts,
      total: usersWithCounts.length,
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(400).json({ error: error.message });
  }
});

// GET specific user's reconciliation history
router.get('/users/:userId/history', async (req, res) => {
  try {
    const { userId } = req.params;

    // Get user details
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id, email, name, role')
      .eq('id', userId)
      .single();

    if (userError || !user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get user's reconciliation history
    const { data: reconciliations, error: recError } = await supabase
      .from('reconciliations')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (recError) throw recError;

    res.json({
      success: true,
      user,
      reconciliations: reconciliations || [],
      total: reconciliations?.length || 0,
    });
  } catch (error) {
    console.error('Error fetching user history:', error);
    res.status(400).json({ error: error.message });
  }
});

// POST: Change user role (admin only can change others' roles)
router.post('/users/:userId/role', async (req, res) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    // Validate role
    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    // Prevent self-demotion from admin
    if (userId === req.user.id && role !== 'admin') {
      return res.status(400).json({ error: 'Cannot change your own admin status' });
    }

    const { error } = await supabase
      .from('users')
      .update({ role })
      .eq('id', userId);

    if (error) throw error;

    res.json({ success: true, message: `User role updated to ${role}` });
  } catch (error) {
    console.error('Error updating user role:', error);
    res.status(400).json({ error: error.message });
  }
});

export default router;
