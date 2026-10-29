import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseKey = process.env.REACT_APP_SUPABASE_PUBLISHABLE_KEY;

const REMEMBER_KEY = "flashtrack-remember-me";

// "Keep me signed in" off = session lives in sessionStorage and ends when the browser closes.
// The PKCE code verifier always uses localStorage so reset links still work in a new tab.
function pickStorage(key)
{
  if (key.endsWith("-code-verifier")) return window.localStorage;
  return window.localStorage.getItem(REMEMBER_KEY) === "false" ? window.sessionStorage : window.localStorage;
}

const authStorage = {
  getItem: (key) => pickStorage(key).getItem(key),
  setItem: (key, value) => pickStorage(key).setItem(key, value),
  removeItem: (key) => {
    window.localStorage.removeItem(key);
    window.sessionStorage.removeItem(key);
  },
};

export function setRememberMe(remember)
{
  window.localStorage.setItem(REMEMBER_KEY, remember ? "true" : "false");
}

// pkce keeps email link tokens out of the # so they don't clash with HashRouter
export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { flowType: "pkce", storage: authStorage }
});
