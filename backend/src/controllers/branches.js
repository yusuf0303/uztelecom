const Branch = require('../models/Branch');

exports.getBranches = async (req, res) => {
  try {
    const branches = await Branch.find().sort({ createdAt: -1 });
    res.json(branches);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createBranch = async (req, res) => {
  const { name, latitude, longitude, geofence_radius_meters } = req.body;
  try {
    const newBranch = new Branch({
      name,
      latitude,
      longitude,
      geofence_radius_meters: geofence_radius_meters || 50
    });
    const saved = await newBranch.save();
    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.updateBranch = async (req, res) => {
  const { id } = req.params;
  const { name, latitude, longitude, geofence_radius_meters } = req.body;
  try {
    const updated = await Branch.findByIdAndUpdate(
      id,
      { name, latitude, longitude, geofence_radius_meters },
      { new: true }
    );
    if (!updated) return res.status(404).json({ message: 'Branch not found' });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.deleteBranch = async (req, res) => {
  const { id } = req.params;
  try {
    const deleted = await Branch.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ message: 'Branch not found' });
    res.json({ message: 'Branch deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
