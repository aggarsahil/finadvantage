import express from 'express';
import { supabase } from '../index.js';
import { compareRecords } from '../utils/reconciler.js';

const router = express.Router();

router.post('/compare', async (req, res) => {
  try {
    const { ledgerData, statementData, ledgerFileName, statementFileName } = req.body;
    const userId = req.user.id;

    console.log('Compare request:', { hasLedger: !!ledgerData, hasStatement: !!statementData, ledgerIsArray: Array.isArray(ledgerData), statementIsArray: Array.isArray(statementData), ledgerLen: ledgerData?.length, statementLen: statementData?.length });

    if (!ledgerData || !statementData || !Array.isArray(ledgerData) || !Array.isArray(statementData)) {
      return res.status(400).json({ error: 'Invalid data provided' });
    }

    // Compare records in memory (data already parsed on frontend)
    const result = compareRecords(ledgerData, statementData);

    // Store reconciliation result for audit trail
    const { data: reconciliation, error: recError } = await supabase
      .from('reconciliations')
      .insert({
        user_id: userId,
        ledger_file_name: ledgerFileName,
        statement_file_name: statementFileName,
        result,
        created_at: new Date(),
      })
      .select();

    if (recError) throw recError;

    res.json({
      success: true,
      reconciliationId: reconciliation[0].id,
      ...result,
    });
  } catch (error) {
    console.error('Error comparing records:', error.message, error.stack);
    res.status(400).json({ error: error.message });
  }
});

// GET user's reconciliation history
router.get('/history', async (req, res) => {
  try {
    const userId = req.user.id;

    const { data, error } = await supabase
      .from('reconciliations')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json({
      success: true,
      data: data || [],
      total: data?.length || 0,
    });
  } catch (error) {
    console.error('Error fetching history:', error);
    res.status(400).json({ error: error.message });
  }
});

// GET specific reconciliation details
router.get('/:reconciliationId', async (req, res) => {
  try {
    const { reconciliationId } = req.params;
    const userId = req.user.id;

    const { data, error } = await supabase
      .from('reconciliations')
      .select('*')
      .eq('id', reconciliationId)
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      return res.status(404).json({ error: 'Reconciliation not found' });
    }

    res.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching reconciliation:', error);
    res.status(400).json({ error: error.message });
  }
});

export default router;
