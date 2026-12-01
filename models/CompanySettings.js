const mongoose = require('mongoose');

const companySettingsSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      default: 'AssetFlow Technologies',
    },
    email: {
      type: String,
      default: 'support@assetflow.com',
    },
    phone: {
      type: String,
      default: '+91 98765 00000',
    },
    address: {
      type: String,
      default: 'Kochi, Kerala, India',
    },
  },
  {
    timestamps: true,
  }
);

const CompanySettings = mongoose.model(
  'CompanySettings',
  companySettingsSchema
);

module.exports = CompanySettings;
