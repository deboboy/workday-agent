import express from 'express';
const router = express.Router();

router.get('/', (req, res) => {
  res.json({ success: false, message: 'Partner routes not implemented yet' });
});

export default router;