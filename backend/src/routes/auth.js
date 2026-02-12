import express from 'express';
const router = express.Router();

router.post('/login', (req, res) => {
  res.json({ success: false, message: 'Auth not implemented yet' });
});

export default router;