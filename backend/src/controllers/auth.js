const jwt = require('jsonwebtoken');

exports.login = async (req, res) => {
  const { password } = req.body;
  const configuredPassword = process.env.ADMIN_PASSWORD || 'admin123';

  if (password === configuredPassword) {
    const token = jwt.sign(
      { role: 'admin' },
      process.env.JWT_SECRET || 'super_secret_key',
      { expiresIn: '7d' }
    );
    return res.json({ token, role: 'admin' });
  }

  return res.status(401).json({ message: 'Noto\'g\'ri parol!' }); // Invalid password
};

exports.verify = async (req, res) => {
  return res.json({ status: 'valid', role: 'admin' });
};
