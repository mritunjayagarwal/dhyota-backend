const express = require('express');
const multer = require('multer');
const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');
const Campaign = require('../models/Campaign');
const upload = require('../middleware/upload');

const router = express.Router();

// POST /api/campaigns/upload - Upload XLSX file and store campaign data
router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    // Read the uploaded file
    const filePath = req.file.path;
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0]; // Get first sheet
    const worksheet = workbook.Sheets[sheetName];
    
    // Convert sheet to JSON
    const jsonData = XLSX.utils.sheet_to_json(worksheet);
    
    if (jsonData.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No data found in the Excel file'
      });
    }

    // Process and validate campaign data
    const campaigns = [];
    const errors = [];

    jsonData.forEach((row, index) => {
      try {
        // Map Excel columns to campaign fields
        // Expected columns: title, description, enrollmentCount (optional)
        const campaign = {
          title: row.title || row.Title || row.Campaign || row.campaign,
          description: row.description || row.Description || row.desc || row.Desc,
          enrollmentCount: parseInt(row.enrollmentCount || row.EnrollmentCount || row.count || row.Count || 0),
          status: row.status || row.Status || 'active'
        };

        // Validate required fields
        if (!campaign.title || !campaign.description) {
          errors.push(`Row ${index + 2}: Missing required fields (title or description)`);
          return;
        }

        // Validate enrollment count
        if (isNaN(campaign.enrollmentCount) || campaign.enrollmentCount < 0) {
          campaign.enrollmentCount = 0;
        }

        campaigns.push(campaign);
      } catch (error) {
        errors.push(`Row ${index + 2}: ${error.message}`);
      }
    });

    if (campaigns.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid campaign data found',
        errors: errors
      });
    }

    // Insert campaigns into MongoDB
    const result = await Campaign.insertMany(campaigns, { ordered: false });

    // Clean up uploaded file
    fs.unlinkSync(filePath);

    res.status(200).json({
      success: true,
      message: `Successfully imported ${result.length} campaigns`,
      data: {
        imported: result.length,
        totalRows: jsonData.length,
        errors: errors.length > 0 ? errors : null
      }
    });

  } catch (error) {
    console.error('Upload error:', error);
    
    // Clean up uploaded file if it exists
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.status(500).json({
      success: false,
      message: 'Error processing file',
      error: error.message
    });
  }
});

// GET /api/campaigns - Get all campaigns
router.get('/', async (req, res) => {
  try {
    const campaigns = await Campaign.find().sort({ createdAt: -1 });
    
    res.status(200).json({
      success: true,
      count: campaigns.length,
      data: campaigns
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching campaigns',
      error: error.message
    });
  }
});

// GET /api/campaigns/:id - Get single campaign
router.get('/:id', async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.id);
    
    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: 'Campaign not found'
      });
    }

    res.status(200).json({
      success: true,
      data: campaign
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching campaign',
      error: error.message
    });
  }
});

// PUT /api/campaigns/:id/enroll - Increment enrollment count by 1
router.put('/:id/enroll', async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.id);
    
    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: 'Campaign not found'
      });
    }

    // Check if campaign is active
    if (campaign.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Cannot enroll in inactive campaign'
      });
    }

    // Increment enrollment count by 1
    const updatedCampaign = await Campaign.findByIdAndUpdate(
      req.params.id,
      { 
        $inc: { enrollmentCount: 1 },
        updatedAt: new Date()
      },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Enrollment count increased successfully',
      data: {
        campaignId: updatedCampaign._id,
        title: updatedCampaign.title,
        enrollmentCount: updatedCampaign.enrollmentCount,
        previousCount: updatedCampaign.enrollmentCount - 1
      }
    });

  } catch (error) {
    console.error('Enrollment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating enrollment count',
      error: error.message
    });
  }
});

// PUT /api/campaigns/:id - Update campaign details
router.put('/:id', async (req, res) => {
  try {
    const { title, description, status } = req.body;
    
    const updateData = {};
    if (title) updateData.title = title;
    if (description) updateData.description = description;
    if (status) updateData.status = status;
    updateData.updatedAt = new Date();

    const campaign = await Campaign.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!campaign) {
      return res.status(404).json({
        success: false,
        message: 'Campaign not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Campaign updated successfully',
      data: campaign
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating campaign',
      error: error.message
    });
  }
});

module.exports = router;
