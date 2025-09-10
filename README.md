# Dhyota Backend

A simple Node.js backend server with Express.js.

## Features

- Express.js server
- MongoDB integration with Mongoose
- CORS enabled
- Health check endpoint with database status
- Error handling
- Environment variable support

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file in the root directory:
```
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/dhyota
```

3. Start the server:
```bash
# Development mode (with auto-restart)
npm run dev

# Production mode
npm start
```

## API Endpoints

### Health Check
- **GET** `/api/health`
- Returns server status and uptime information

### Campaign Management
- **POST** `/api/campaigns/upload`
- Upload XLSX file to import campaign data
- **GET** `/api/campaigns`
- Get all campaigns
- **GET** `/api/campaigns/:id`
- Get single campaign by ID
- **PUT** `/api/campaigns/:id/enroll`
- Increment enrollment count by 1 for a campaign
- **PUT** `/api/campaigns/:id`
- Update campaign details (title, description, status)

## Example Response

```json
{
  "success": true,
  "message": "Server is running successfully",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "uptime": 123.456,
  "database": "Connected"
}
```

## MongoDB Setup

Make sure you have MongoDB installed and running on your system:

1. **Local MongoDB**: Install MongoDB locally and ensure it's running on port 27017
2. **MongoDB Atlas**: Use a cloud MongoDB instance and update the `MONGODB_URI` in your `.env` file
3. **Docker**: Run MongoDB in a Docker container:
   ```bash
   docker run -d -p 27017:27017 --name mongodb mongo:latest
   ```

## File Upload

The server supports uploading XLSX files to import campaign data. The Excel file should contain columns for:
- `title` or `Title` - Campaign title
- `description` or `Description` - Campaign description  
- `enrollmentCount` or `EnrollmentCount` (optional) - Number of enrollments
- `status` or `Status` (optional) - Campaign status

### Example Excel Structure:
| title | description | enrollmentCount | status |
|-------|-------------|-----------------|--------|
| Summer Campaign | A fun summer event | 150 | active |
| Winter Drive | Winter charity drive | 75 | active |

## API Usage Examples

### 1. Health Check
```bash
curl -X GET http://localhost:3000/api/health
```

### 2. Upload Campaign Data (XLSX)
```bash
curl -X POST \
  -F "file=@campaigns.xlsx" \
  http://localhost:3000/api/campaigns/upload
```

### 3. Get All Campaigns
```bash
curl -X GET http://localhost:3000/api/campaigns
```

### 4. Get Single Campaign
```bash
curl -X GET http://localhost:3000/api/campaigns/64f1a2b3c4d5e6f7g8h9i0j1
```

### 5. Enroll in Campaign
```bash
curl -X PUT http://localhost:3000/api/campaigns/64f1a2b3c4d5e6f7g8h9i0j1/enroll
```

**Response:**
```json
{
  "success": true,
  "message": "Enrollment count increased successfully",
  "data": {
    "campaignId": "64f1a2b3c4d5e6f7g8h9i0j1",
    "title": "Summer Campaign",
    "enrollmentCount": 151,
    "previousCount": 150
  }
}
```

### 6. Update Campaign
```bash
curl -X PUT \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Updated Campaign Title",
    "description": "Updated description",
    "status": "active"
  }' \
  http://localhost:3000/api/campaigns/64f1a2b3c4d5e6f7g8h9i0j1
```

## Server Information

- Default port: 3000
- Health check: http://localhost:3000/api/health
- File upload: http://localhost:3000/api/campaigns/upload
