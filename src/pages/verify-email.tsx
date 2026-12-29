import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { Button, CircularProgress, Typography } from '@mui/material';
import { useAuth } from 'src/hooks/use-auth';
import { AuthShell } from 'src/components/authentication/auth-shell';
import { authApi, toApiError } from 'src/services/api-auth';
import { getSafeReturnUrl } from 'src/utils/safe-return-url';
import { MOCK_VERIFICATION_TOKEN_KEY } from 'src/services/api-config';

type VerificationStatus = 'loading' | 'success' | 'error';

export default function VerifyEmailPage() {
  const { isInitialized, isAuthenticated, refreshUser } = useAuth();
  const router = useRouter();
  const [status, setStatus] = useState<VerificationStatus>('loading');
  const [message, setMessage] = useState<string>('Verificando tu email...');
  const attemptedToken = useRef<Promise<any> | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!router.isReady || !isInitialized) {
      return undefined;
    }

    const token = router.query.token;

    if (typeof token !== 'string' || !token) {
      setStatus('error');
      setMessage('Token no proporcionado o inválido.');
      return undefined;
    }

    const verifyEmail = async (verificationToken: string) => {
      try {
        const request =
          attemptedToken.current || authApi.verifyEmail(verificationToken);
        attemptedToken.current = request;
        const data = await request;

        if (!data.active) {
          setStatus('error');
          setMessage(
            data.message ||
              'Error en la verificación. El token puede ser inválido o haber expirado.'
          );
          return;
        }

        setStatus('success');
        setMessage('¡Email verificado correctamente!');

        if (typeof window !== 'undefined') {
          window.sessionStorage.removeItem(MOCK_VERIFICATION_TOKEN_KEY);
        }

        if (isAuthenticated) {
          try {
            await refreshUser();
          } catch (refreshError) {
            // La verificación fue exitosa; el botón de continuación puede
            // volver a resolver el estado de sesión.
          }
        }
      } catch (error) {
        setStatus('error');
        setMessage(
          toApiError(
            error,
            'Error al verificar el correo electrónico. Intenta de nuevo más tarde.'
          ).message
        );
      }
    };

    verifyEmail(token);

    return undefined;
    // `refreshUser` es estable (useCallback).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    router.isReady,
    router.query.token,
    router.query.returnUrl,
    isInitialized,
    isAuthenticated,
    retry,
  ]);

  return (
    <AuthShell
      description={
        status === 'error' ? (
          <Typography
            color="error"
            component="span"
          >
            {message}
          </Typography>
        ) : (
          message
        )
      }
      title="Verificación de email"
    >
      {status === 'loading' && <CircularProgress />}

      {status === 'success' && (
        <Button
          fullWidth
          onClick={() =>
            router.push(
              isAuthenticated
                ? getSafeReturnUrl(router.query.returnUrl)
                : { pathname: '/login', query: { verified: '1' } }
            )
          }
          size="large"
          variant="contained"
        >
          Continuar
        </Button>
      )}

      {status === 'error' && (
        <Button
          fullWidth
          onClick={() => {
            attemptedToken.current = null;
            setStatus('loading');
            setMessage('Verificando tu email...');
            setRetry((value) => value + 1);
          }}
          size="large"
          variant="outlined"
        >
          Reintentar
        </Button>
      )}
    </AuthShell>
  );
}
