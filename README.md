# Effect Monorepo Template

This template provides a solid foundation for building scalable and maintainable TypeScript applications with Effect. It includes a chat service with RAG (Retrieval Augmented Generation) capabilities powered by OpenRouter.

## Setup

1. **Install dependencies**:
   ```sh
   pnpm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and add your OpenRouter API key:
   ```sh
   cp .env.example .env
   ```

   Edit `.env` and set your API key:
   ```
   OPENROUTER_API_KEY=your-api-key-here
   ```

   Get your API key from [OpenRouter](https://openrouter.ai/keys).

3. **Start the server**:
   ```sh
   pnpm --filter @template/server tsx src/server.ts
   ```

   The server will start on port 3000. 

## Running Code

This template leverages [tsx](https://tsx.is) to allow execution of TypeScript files via NodeJS as if they were written in plain JavaScript.

To execute a file with `tsx`:

```sh
pnpm tsx ./path/to/the/file.ts
```

## Operations

**Building**

To build all packages in the monorepo:

```sh
pnpm build
```

**Testing**

To test all packages in the monorepo:

```sh
pnpm test
```

