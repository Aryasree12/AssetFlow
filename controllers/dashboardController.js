const Asset = require('../models/Asset');
const User = require('../models/User');

const getDashboardStats = async (req, res) => {
  try {
    const [
      totalAssets,
      availableAssets,
      assignedAssets,
      maintenanceAssets,
      retiredAssets,
      totalUsers,
    ] = await Promise.all([
      Asset.countDocuments(),
      Asset.countDocuments({ status: 'Available' }),
      Asset.countDocuments({ status: 'Assigned' }),
      Asset.countDocuments({ status: 'Maintenance' }),
      Asset.countDocuments({ status: 'Retired' }),
      User.countDocuments(),
    ]);

    res.status(200).json({
      success: true,
      stats: {
        totalAssets,
        availableAssets,
        assignedAssets,
        maintenanceAssets,
        retiredAssets,
        totalUsers,
      },
    });
  } catch (error) {
    console.error('Dashboard error:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard statistics',
    });
  }
};

module.exports = { getDashboardStats };
