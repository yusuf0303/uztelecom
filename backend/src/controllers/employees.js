const User = require('../models/User');
const { sendApprovalNotification } = require('../bot/index');

exports.getEmployees = async (req, res) => {
  try {
    const employees = await User.find()
      .populate('branch_id', 'name')
      .sort({ createdAt: -1 });
    res.json(employees);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateEmployee = async (req, res) => {
  const { id } = req.params;
  const { status, branch_id, role, full_name, phone_number } = req.body;
  try {
    const oldUser = await User.findById(id);
    const updated = await User.findByIdAndUpdate(
      id,
      { status, branch_id, role, full_name, phone_number },
      { new: true }
    ).populate('branch_id', 'name');
    
    if (!updated) return res.status(404).json({ message: 'Employee not found' });

    // Send Telegram notification if employee status changes to active
    if (status === 'active' && (!oldUser || oldUser.status !== 'active')) {
      await sendApprovalNotification(
        updated.telegram_id, 
        updated.full_name, 
        updated.branch_id ? updated.branch_id.name : 'Noma\'lum'
      );
    }
    
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.deleteEmployee = async (req, res) => {
  const { id } = req.params;
  try {
    const deleted = await User.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ message: 'Employee not found' });
    res.json({ message: 'Employee deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
