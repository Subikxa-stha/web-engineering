import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { user, login, logout } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('student@example.com');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    await login(email);
    setIsSubmitting(false);
    navigate('/users');
  }

  return (
    <Card className="mx-auto max-w-md">
      <h1 className="mb-1 text-2xl font-bold">Login</h1>
      <p className="mb-4 text-muted">
        Demo sign-in for Unit 2. Use any email address.
      </p>

      {user ? (
        <div className="space-y-3">
          <p>
            Signed in as <strong>{user.email}</strong>
          </p>
          <Button type="button" variant="ghost" onClick={logout}>
            Log out
          </Button>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit}>
          <label className="flex flex-col gap-1">
            <span className="text-sm text-muted">Email</span>
            <input
              className="rounded-card border border-line bg-surface px-3 py-2"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      )}
    </Card>
  );
}
