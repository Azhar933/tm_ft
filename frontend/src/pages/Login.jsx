import { useState, useContext, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import ShopContext from "../context/ShopContextInstance";
import api from "../lib/api";
import usePageMetadata from "../hooks/usePageMetadata";
import googleIcon from "../assets/social/google.png";
import facebookIcon from "../assets/social/facebook.png";
import twitterIcon from "../assets/social/twitter.png";

const resolveAuthMode = (location) => {
  const stateMode = location?.state?.mode;
  if (stateMode === "signup" || stateMode === "Sign Up") return "Sign Up";
  if (stateMode === "login" || stateMode === "Login") return "Login";

  const params = new URLSearchParams(location?.search || "");
  const queryMode = params.get("mode");
  if (queryMode === "signup") return "Sign Up";
  if (queryMode === "login") return "Login";

  return "Login";
};

const REDIRECT_STORAGE_KEY = "tm_post_login_redirect";

const resolveRedirectTarget = (location) => {
  const fromState = location?.state?.from;
  if (fromState) {
    if (typeof fromState === "string") return fromState;
    const pathname = fromState.pathname || "/";
    const search = fromState.search || "";
    return `${pathname}${search}`;
  }
  const storedRedirect = sessionStorage.getItem(REDIRECT_STORAGE_KEY);
  if (storedRedirect) {
    return storedRedirect;
  }
  return "/orders";
};

export default function Login() {
  const { loginUser, isAuthenticated } = useContext(ShopContext);
  const location = useLocation();

  const RECENT_LOGINS_KEY = "tm_recent_logins";

  const [currentState, setCurrentState] = useState(() => resolveAuthMode(location)); // Toggle Login/Signup
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [recentLogins, setRecentLogins] = useState([]);
  const didSubmitRef = useRef(false);
  const didAuthRedirectRef = useRef(false);

  const navigate = useNavigate();
  const redirectTarget = resolveRedirectTarget(location);
  const backendBaseUrl = (import.meta.env.VITE_BACKEND_URL || "http://localhost:4000").replace(/\/$/, "");

  usePageMetadata({
    title: currentState === "Sign Up" ? "Create a TinyMillion Account" : "Sign in to TinyMillion",
    description:
      "Access TinyMillion orders, track deliveries, and unlock creator mini stores by logging in or creating an account.",
    keywords: "TinyMillion login, TinyMillion signup, customer account",
    canonical: "/login",
    robots: "noindex, nofollow",
    structuredData: ({ absoluteCanonical, baseTitle }) => [
      {
        "@context": "https://schema.org",
        "@type": currentState === "Sign Up" ? "RegisterAction" : "LoginAction",
        "@id": `${absoluteCanonical}#auth`,
        name: baseTitle,
        target: absoluteCanonical,
      },
    ],
  });

  useEffect(() => {
    const stored = localStorage.getItem(RECENT_LOGINS_KEY);
    if (!stored) return;
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        setRecentLogins(parsed);
      }
    } catch (err) {
      localStorage.removeItem(RECENT_LOGINS_KEY);
    }
  }, []);

  useEffect(() => {
    setCurrentState(resolveAuthMode(location));
  }, [location]);

  useEffect(() => {
    if (!isAuthenticated || didSubmitRef.current || didAuthRedirectRef.current) return;
    didAuthRedirectRef.current = true;
    sessionStorage.removeItem(REDIRECT_STORAGE_KEY);
    navigate(redirectTarget, { replace: true });
  }, [isAuthenticated, navigate, redirectTarget]);

  const saveRecentLogin = ({ email: recentEmail, name: recentName }) => {
    const entry = {
      email: recentEmail,
      name: recentName,
      lastUsedAt: Date.now(),
    };

    setRecentLogins((prev) => {
      const filtered = prev.filter((item) => item.email !== recentEmail);
      const next = [entry, ...filtered].slice(0, 3);
      localStorage.setItem(RECENT_LOGINS_KEY, JSON.stringify(next));
      return next;
    });
  };

 const handleRemoveRecentLogin = (recentEmail) => {
    setRecentLogins((prev) => {
      const next = prev.filter((item) => item.email !== recentEmail);
      localStorage.setItem(RECENT_LOGINS_KEY, JSON.stringify(next));
      return next;
    });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      let response;
      if (currentState === "Sign Up") {
        response = await api.post("/api/user/register", { name, email, password });
      } else {
        response = await api.post("/api/user/login", { email, password });
      }

      const data = response.data;
      if (data?.success && data?.token) {
        loginUser(data.token); // update global context
        const inferredName = name.trim() || email.split("@")[0];
        saveRecentLogin({ email, name: inferredName });
        toast.success(`${currentState} successful!`);
        sessionStorage.removeItem(REDIRECT_STORAGE_KEY);
        navigate(redirectTarget, { replace: true });
      } else {
        toast.error(data?.message || `${currentState} failed`);
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err.message || `${currentState} failed`;
      toast.error(msg);
    }
  };

  useEffect(() => {
    const hashParams = new URLSearchParams(location.hash.replace(/^#/, ""));
    const params = new URLSearchParams(location.search);
    const tokenFromHash = hashParams.get("token");
    const tokenFromQuery = params.get("token");
    const oauthToken = tokenFromHash || tokenFromQuery;
    if (oauthToken) {
      
      const oauthRedirectTarget = resolveRedirectTarget(location);
      const completeOauthLogin = async () => {  
        window.history.replaceState(window.history.state, "", location.pathname);
        loginUser(oauthToken);
        didSubmitRef.current = true;
        let oauthEmail = "google-oauth";
        let oauthName = "Google user";

        try {
          const meRes = await api.get("/api/user/me", {
            headers: { Authorization: `Bearer ${oauthToken}` },
          });
          const user = meRes?.data?.user;
          oauthEmail = user?.email || oauthEmail;
          oauthName = user?.name || oauthName;
        } catch (error) {
          console.log(error);
        }

        saveRecentLogin({ email: oauthEmail, name: oauthName });
        toast.success("Google login successful!");
        sessionStorage.removeItem(REDIRECT_STORAGE_KEY);
        navigate(oauthRedirectTarget, { replace: true });
      };

      completeOauthLogin();
    }
  }, [location.search, location.hash, navigate, loginUser]);

  const handleGoogleLogin = () => {
    sessionStorage.setItem(REDIRECT_STORAGE_KEY, redirectTarget);
    window.location.href = `${backendBaseUrl}/auth/google`;
  };

  const handleComingSoon = () => {
    toast.info("Coming soon");
  };

  return (
    <div className="min-h-screen bg-[#f4efe9] px-4 py-12 text-gray-900">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 rounded-[32px] bg-[#f9f5f0] px-6 py-10 shadow-lg sm:px-10 lg:px-16">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3 text-center">
            <h1 className="text-3xl font-semibold text-[#0f3c2c] sm:text-4xl">Welcome back</h1>
            <p className="text-sm text-gray-600 sm:text-base">Join the world&apos;s largest community</p>
          </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white/80 p-4">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-gray-500">Recent logins</p>
              <div className="mt-3 flex flex-wrap gap-3">
                {recentLogins.length > 0 ? (
                  recentLogins.map((login) => (
                    <div
                      key={login.email}
                      className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 shadow-sm"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f7d7c8] text-xs font-semibold">
                        {(login.name || "User")
                          .split(" ")
                          .map((part) => part[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase()}
                      </span>
                      <div className="flex flex-col">
                        <span className="text-xs font-medium">{login.name}</span>
                        <span className="text-[10px] text-gray-400">{login.email}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveRecentLogin(login.email)}
                        className="text-[10px] font-semibold text-gray-400 hover:text-gray-600"
                      >
                        Remove
                      </button>
                    </div>
                  ))
                ) : (
                  <span className="text-xs text-gray-400">No recent logins yet.</span>
                )}
                <button
                  type="button"
                  onClick={() => setCurrentState("Sign Up")}
                  className="flex items-center gap-2 rounded-xl bg-[#f26440] px-4 py-2 text-xs font-semibold text-white"
                >
                  + Add Account
                </button>
              </div>
            </div>
            <div className="flex flex-col gap-2 text-right text-xs text-gray-600">
              <span className="font-semibold text-gray-700">Sign up</span>
              <span>Help</span>
              <span className="font-medium text-[#0f3c2c] underline">This video will help you</span>
            </div>
          </div>
        </div>

        <div className="w-full flex items-center gap-3">
          <span className="flex-1 h-px bg-gray-200" />
          <span className="text-xs uppercase tracking-[0.2em] text-gray-400">or</span>
          <span className="flex-1 h-px bg-gray-200" />
        </div>

      <form
          onSubmit={onSubmit}
          className="mx-auto flex w-full max-w-2xl flex-col gap-4 rounded-3xl bg-white p-6 shadow-md sm:p-8"
        >
          {currentState === "Sign Up" && (
            <input
              onChange={(e) => setName(e.target.value)}
              value={name}
              type="text"
              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:border-[#0f3c2c] focus:outline-none"
              placeholder="Full name"
              required
            />
          )}

          <input
            onChange={(e) => setEmail(e.target.value)}
            value={email}
            type="email"
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:border-[#0f3c2c] focus:outline-none"
            placeholder="Phone number, username or email"
            required
          />
          <input
            onChange={(e) => setPassword(e.target.value)}
            value={password}
            type="password"
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:border-[#0f3c2c] focus:outline-none"
            placeholder="Password"
            required
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
            <label className="flex items-center gap-2">
              <input type="checkbox" className="h-4 w-4 rounded border-gray-300" />
              Remember for 30 days
            </label>
            <button type="button" className="font-medium text-[#0f3c2c]">
              Forgot password
            </button>
          </div>

          <button className="rounded-full bg-[#0f3c2c] py-3 text-sm font-semibold text-white">
            {currentState === "Login" ? "Sign In" : "Create New Account"}
          </button>

          {currentState === "Login" ? (
            <button
              type="button"
              onClick={() => setCurrentState("Sign Up")}
              className="rounded-full border border-[#f26440] py-3 text-sm font-semibold text-[#f26440]"
            >
              Create New Account
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCurrentState("Login")}
              className="rounded-full border border-gray-300 py-3 text-sm font-semibold text-gray-600"
            >
              Back to Login
            </button>
          )}

          <div className="flex items-center gap-4">
            <span className="flex-1 border-t border-gray-200" />
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-gray-400">Or continue with</span>
            <span className="flex-1 border-t border-gray-200" />
          </div>

          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white shadow-sm"
              aria-label="Continue with Google"
            >
              <img src={googleIcon} alt="Google" className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={handleComingSoon}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white shadow-sm"
              aria-label="Continue with Facebook"
            >
              <img src={facebookIcon} alt="Facebook" className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={handleComingSoon}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white shadow-sm"
              aria-label="Continue with Twitter"
            >
              <img src={twitterIcon} alt="Twitter" className="h-6 w-6" />
            </button>
          </div>

          <p className="text-center text-[11px] text-gray-400">
            By clicking button above, you agree to our terms of use and privacy policies.
          </p>
        </form>
      </div>
    </div>
  );
}