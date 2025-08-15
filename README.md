# Collaborative AI-Powered Knowledge Hub

A modern platform where teams and communities can create, organize, and collaborate on shared knowledge bases in real time.

## 🚀 Features

### Core Functionality
- **Real-time Collaborative Editing** - Multiple users can edit documents simultaneously
- **AI-Powered Content Suggestions** - Get intelligent suggestions while typing
- **Rich Text Editor** - Markdown support with media embedding
- **Semantic Search** - AI-powered search across your knowledge base
- **Role-based Access Control** - Admin, Editor, and Viewer roles
- **Workspace Management** - Organize content into workspaces and pages

### Modern UI/UX
- **Responsive Design** - Works seamlessly on desktop, tablet, and mobile
- **Dark/Light Theme** - Toggle between themes for comfortable viewing
- **Real-time Updates** - See changes as they happen with WebSocket connections
- **Intuitive Navigation** - Easy-to-use interface for content discovery

### Advanced Features
- **Version History** - Track changes and revert when needed
- **Comment Threads** - Discuss content with inline annotations
- **Analytics Dashboard** - Monitor workspace activity and engagement
- **API Integrations** - Connect with Slack, Notion, Trello, and more

## 🏗️ Architecture

- **Frontend**: React + Vite with TypeScript
- **Backend**: Node.js + NestJS with GraphQL & REST APIs
- **Database**: PostgreSQL with full-text search
- **Real-time**: WebSocket connections for live collaboration
- **AI Integration**: OpenAI API for semantic search and content suggestions
- **Deployment**: Docker Compose for easy development and deployment

## 🛠️ Tech Stack

### Frontend
- React 18 with TypeScript
- Vite for fast development
- Tailwind CSS for styling
- Socket.io-client for real-time features
- React Query for data fetching
- React Hook Form for forms

### Backend
- NestJS framework
- TypeORM for database operations
- GraphQL with Apollo Server
- Socket.io for WebSocket connections
- JWT for authentication
- OpenAI API integration

### Database
- PostgreSQL 15
- Full-text search indexing
- Optimized relational schema

### DevOps
- Docker & Docker Compose
- Multi-container architecture
- Environment-based configuration

## 📦 Quick Start

### Prerequisites
- Docker and Docker Compose
- Node.js 18+ (for local development)
- PostgreSQL (handled by Docker)

### Development Setup
```bash
# Clone the repository
git clone <repository-url>
cd knowledgehub

# Start all services
docker-compose up -d

# Install frontend dependencies (if developing locally)
cd frontend
npm install

# Install backend dependencies (if developing locally)
cd ../backend
npm install

# Start development servers
npm run dev:frontend  # Frontend on http://localhost:3000
npm run dev:backend   # Backend on http://localhost:3001
```

### Environment Variables
Create `.env` files in both `frontend/` and `backend/` directories:

```env
# Backend .env
DATABASE_URL=postgresql://user:password@localhost:5432/knowledgehub
JWT_SECRET=your-jwt-secret
OPENAI_API_KEY=your-openai-api-key
PORT=3001

# Frontend .env
VITE_API_URL=http://localhost:3001
VITE_WS_URL=ws://localhost:3001
```

## 🎯 Project Structure

```
knowledgehub/
├── frontend/                 # React + Vite application
├── backend/                  # NestJS API server
├── database/                 # Database migrations and seeds
├── docker-compose.yml        # Multi-container setup
├── .github/                  # GitHub Actions workflows
└── docs/                     # Documentation
```

## 🔧 Development

### Frontend Development
```bash
cd frontend
npm install
npm run dev
```

### Backend Development
```bash
cd backend
npm install
npm run start:dev
```

### Database Migrations
```bash
cd backend
npm run migration:generate
npm run migration:run
```

## 🚀 Deployment

### Production Build
```bash
# Build all services
docker-compose -f docker-compose.prod.yml build

# Deploy
docker-compose -f docker-compose.prod.yml up -d
```

## 📝 API Documentation

- **GraphQL Playground**: http://localhost:3001/graphql
- **REST API**: http://localhost:3001/api
- **WebSocket**: ws://localhost:3001

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the documentation in `/docs`
- Review the API documentation

---

Built with ❤️ using modern web technologies and AI capabilities. 