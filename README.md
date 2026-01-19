# Chore Chart

Household member management app with TypeScript backend designed for AWS Lambda deployment.

## Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Hono (minimal, Lambda-ready)
- **Database**: DynamoDB
- **Frontend**: Plain HTML/CSS/JS

## Project Structure

```
chore-chart/
├── src/
│   ├── index.ts          # Local dev server entry point
│   ├── lambda.ts         # Lambda handler wrapper
│   ├── routes/
│   │   └── members.ts    # Household member routes
│   ├── db/
│   │   └── dynamodb.ts   # DynamoDB client & operations
│   └── types/
│       └── index.ts      # TypeScript types
├── public/
│   ├── index.html        # Main page
│   ├── style.css         # Styles
│   └── app.js            # Frontend JS
├── package.json
├── tsconfig.json
└── README.md
```

## Setup

```bash
npm install
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DYNAMODB_TABLE` | DynamoDB table name | `ChoreChartMembers` |
| `DYNAMODB_ENDPOINT` | Custom DynamoDB endpoint (for local dev) | - |
| `AWS_REGION` | AWS region | `us-east-1` |
| `PORT` | Local server port | `3000` |

## Development

Run locally:

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | /api/members | List all household members |
| POST | /api/members | Add a new member |
| DELETE | /api/members/:id | Remove a member |

### Examples

List members:
```bash
curl http://localhost:3000/api/members
```

Add member:
```bash
curl -X POST -H "Content-Type: application/json" \
  -d '{"name":"Alice"}' \
  http://localhost:3000/api/members
```

Delete member:
```bash
curl -X DELETE http://localhost:3000/api/members/{id}
```

## DynamoDB Table Schema

- **Table name**: ChoreChartMembers
- **Partition key**: `id` (String)
- **Attributes**: `id`, `name`, `createdAt`

## Build

```bash
npm run build
```

## Lambda Deployment

The `src/lambda.ts` exports a `handler` function compatible with AWS Lambda. Build and deploy the `dist/` directory along with `node_modules/`.
