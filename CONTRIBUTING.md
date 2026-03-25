# Contributing to Metworx Portal

Thank you for your interest in contributing to the Metworx Portal project!

## Getting Started

1. **Fork the repository** on GitHub
2. **Clone your fork** locally:
   ```bash
   git clone https://github.com/your-username/metworx-portal.git
   cd metworx-portal
   ```
3. **Create a feature branch**:
   ```bash
   git checkout -b feature/your-feature-name
   ```
4. **Install dependencies**:
   ```bash
   npm run install:all
   ```

## Development Workflow

### Making Changes

- Make your changes in your feature branch
- Follow the existing code style and conventions
- Use TypeScript for all new frontend code
- Add meaningful commit messages

### Testing Before Submitting

```bash
# Type check the frontend
cd frontend
npx tsc --noEmit

# Start the app in dev mode to test manually
npm run dev
```

### Committing

- Write clear, descriptive commit messages
- Reference any related issues: `fixes #123`
- Keep commits atomic and focused

## Submitting a Pull Request

1. **Push your feature branch** to your fork:
   ```bash
   git push origin feature/your-feature-name
   ```
2. **Open a Pull Request** on GitHub with:
   - Clear title describing the change
   - Description of what was changed and why
   - Reference to any related issues
   - Screenshots if UI changes are involved

## Code Guidelines

### TypeScript
- Use strict typing; avoid `any` types
- Add JSDoc comments for complex functions
- Maintain existing code structure

### Frontend (React)
- Functional components with hooks
- Follow existing component organization
- Props should be properly typed
- Keep components focused and reusable

### Backend (Express)
- Use async/await consistently
- Include proper error handling
- Log meaningful messages
- Add JSDoc to exported functions

### Database
- Use Mongoose schemas consistently
- Add indexes for frequently queried fields
- Include timestamps (createdAt, updatedAt)

## Security Considerations

- **Never commit secrets**: `.env` files are gitignored
- **Validate inputs**: Both client-side and server-side
- **Sanitize outputs**: Prevent XSS attacks
- **Use HTTPS in production**: Enforce in CORS config
- **Report vulnerabilities privately**: Don't open public issues for security bugs

## Questions or Issues?

- Open a GitHub Issue for bugs or feature requests
- Check existing issues before opening a duplicate
- Be descriptive and include reproduction steps for bugs

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

**Thank you for helping make Metworx Portal better!**
