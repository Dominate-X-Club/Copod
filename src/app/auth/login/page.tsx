import LoginForm from '../_components/LoginForm';

export default function AuthForm({ searchParams }: { searchParams: { booking?: string } }) {
  return <LoginForm booking={searchParams.booking} />;
}
