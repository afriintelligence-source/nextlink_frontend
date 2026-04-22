<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

<!-- BEGIN:supabase-auth-rules -->
# Supabase auth — login & sign up

## Stack
- Auth is handled entirely on the frontend using the Supabase JS client (`@supabase/supabase-js`)
- The backend (NestJS) only validates JWTs — it does not handle sign in, sign up, or token refresh
- Never send credentials to the NestJS backend

## Environment variables
The Supabase client requires these two variables. Never expose the service role key on the frontend.
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

## Supabase client
Create a single shared client instance. Do not instantiate `createClient` inside components or route handlers.

```ts
// lib/supabase.ts
import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)
```

## Sign up
```ts
const { data, error } = await supabase.auth.signUp({
  email,
  password,
})
```

## Login
```ts
const { data, error } = await supabase.auth.signInWithPassword({
  email,
  password,
})
// data.session.access_token is the JWT to send to the NestJS backend
```

## Logout
```ts
await supabase.auth.signOut()
```

## Accessing the session
```ts
const { data: { session } } = await supabase.auth.getSession()
// session?.access_token — attach this as a Bearer token on API requests
```

## Sending the JWT to the NestJS backend
Always attach the access token as a Bearer header on authenticated requests:
```ts
const { data: { session } } = await supabase.auth.getSession()

fetch('https://your-api.com/auth/me', {
  headers: {
    Authorization: `Bearer ${session?.access_token}`,
  },
})
```

## UI — login / sign up page
- Create a single page at `app/auth/page.tsx` (or `pages/auth.tsx`) that toggles between login and sign up modes
- Use controlled inputs for email and password — no form libraries required
- Show inline error messages from the Supabase `error.message` field
- On successful login, redirect to `/dashboard` (or your app's home route)
- On successful sign up, prompt the user to check their email if email confirmation is enabled in Supabase

## What NOT to do
- Do not store the JWT in localStorage manually — Supabase handles persistence
- Do not create a `/api/auth` route in Next.js to proxy credentials to the backend
- Do not use the service role key anywhere in the frontend codebase
<!-- END:supabase-auth-rules -->