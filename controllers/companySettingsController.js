const CompanySettings = require('../models/CompanySettings');

const getCompanySettings = async (req, res) => {
  try {
    let settings = await CompanySettings.findOne();

    if (!settings) {
      settings = await CompanySettings.create({});
    }

    return res.status(200).json({
      success: true,
      settings,
    });
  } catch (error) {
    console.error('Get company settings error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch company settings',
    });
  }
};

const updateCompanySettings = async (req, res) => {
  try {
    const { name, email, phone, address } = req.body;

    if (!name || !email) {
      return res.status(400).json({
        success: false,
        message: 'Company name and email are required',
      });
    }

    const settings = await CompanySettings.findOneAndUpdate(
      {},
      {
        $set: {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone ? phone.trim() : '',
          address: address ? address.trim() : '',
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Company settings updated successfully',
      settings,
    });
  } catch (error) {
    console.error('Update company settings error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to update company settings',
    });
  }
};

module.exports = {
  getCompanySettings,
  updateCompanySettings,
};
