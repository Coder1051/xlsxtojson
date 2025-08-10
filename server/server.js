const express = require('express');
const multer = require('multer');
const XLSX = require('xlsx');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/')
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  fileFilter: function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext !== '.xlsx' && ext !== '.xls') {
      return cb(new Error('Only Excel files (.xlsx, .xls) are allowed'));
    }
    cb(null, true);
  },
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// Excel to JSON conversion endpoint
app.post('/api/convert', upload.single('excel'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Parse field mappings and selected fields from request
    let fieldMappings = {};
    let selectedFields = [];
    try {
      fieldMappings = JSON.parse(req.body.fieldMappings || '{}');
      selectedFields = JSON.parse(req.body.selectedFields || '[]');
    } catch (e) {
      console.error('Error parsing field mappings or selected fields:', e);
    }

    // Read the Excel file
    const workbook = XLSX.readFile(req.file.path);
    const sheetNames = workbook.SheetNames;
    
    if (sheetNames.length === 0) {
      // Clean up uploaded file
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'Excel file contains no sheets' });
    }

    // Process the first sheet by default
    const firstSheet = workbook.Sheets[sheetNames[0]];
    const jsonData = XLSX.utils.sheet_to_json(firstSheet, { defval: null });

    // Apply field selection and mappings
    let processedData = jsonData;
    
    // If fields are selected, filter and map the data
    if (selectedFields.length > 0) {
      processedData = jsonData.map(row => {
        const newRow = {};
        selectedFields.forEach(field => {
          if (row.hasOwnProperty(field)) {
            const mappedKey = fieldMappings[field] || field;
            newRow[mappedKey] = row[field];
          }
        });
        return newRow;
      });
    } else if (Object.keys(fieldMappings).length > 0) {
      // If no fields selected but mappings exist, include all fields with mappings
      processedData = jsonData.map(row => {
        const newRow = {};
        Object.keys(row).forEach(originalKey => {
          const mappedKey = fieldMappings[originalKey] || originalKey;
          newRow[mappedKey] = row[originalKey];
        });
        return newRow;
      });
    }

    // Clean up uploaded file
    fs.unlinkSync(req.file.path);

    // Send response
    res.json({
      success: true,
      rowCount: processedData.length,
      originalColumns: jsonData.length > 0 ? Object.keys(jsonData[0]) : [],
      data: processedData
    });

  } catch (error) {
    console.error('Error processing Excel file:', error);
    
    // Clean up uploaded file if it exists
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    
    res.status(500).json({ 
      error: 'Failed to process Excel file', 
      details: error.message 
    });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File size too large. Maximum size is 10MB' });
    }
  }
  res.status(500).json({ error: error.message });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});