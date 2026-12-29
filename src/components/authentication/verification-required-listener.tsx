import { useEffect } from "react";
import { useRouter } from "next/router";
import { VERIFICATION_REQUIRED_EVENT } from "src/services/api-client";

export const VerificationRequiredListener = () => {
  const router = useRouter();

  useEffect(() => {
    const handleVerificationRequired = () => {
      if (router.pathname === "/email-verification") return;

      router
        .replace({
          pathname: "/email-verification",
          query: { returnUrl: router.asPath },
        })
        .catch(console.error);
    };

    window.addEventListener(
      VERIFICATION_REQUIRED_EVENT,
      handleVerificationRequired
    );

    return () => {
      window.removeEventListener(
        VERIFICATION_REQUIRED_EVENT,
        handleVerificationRequired
      );
    };
  }, [router]);

  return null;
};
