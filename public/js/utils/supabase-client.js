// Supabase Client Configuration
const SUPABASE_URL = 'https://bxiqixdxredykguzxmgs.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ4aXFpeGR4cmVkeWtndXp4bWdzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA1MDU1NDEsImV4cCI6MjA3NjA4MTU0MX0.nKn09lslFUDa767wu7DzTbdZzCV-jkV16hLTZiw9ugE';

// Initialize Supabase client
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Auth state management
let currentUser = null;

// Initialize auth state
async function initAuth() {
  const { data: { session } } = await supabase.auth.getSession();
  currentUser = session?.user || null;
  
  // Listen for auth changes
  supabase.auth.onAuthStateChange((event, session) => {
    currentUser = session?.user || null;
    
    if (event === 'SIGNED_IN') {
      window.router.navigate('/');
    } else if (event === 'SIGNED_OUT') {
      window.router.navigate('/auth');
    }
  });
  
  return currentUser;
}

// Get current user
function getCurrentUser() {
  return currentUser;
}

// Check if user is authenticated
function isAuthenticated() {
  return currentUser !== null;
}

// Sign up
async function signUp(email, password, fullName) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName
      }
    }
  });
  
  if (error) throw error;
  
  // Create profile
  if (data.user) {
    await supabase.from('profiles').insert({
      user_id: data.user.id,
      full_name: fullName
    });
  }
  
  return data;
}

// Sign in
async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });
  
  if (error) throw error;
  return data;
}

// Sign out
async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

// Export for global use
window.supabase = supabase;
window.auth = {
  initAuth,
  getCurrentUser,
  isAuthenticated,
  signUp,
  signIn,
  signOut
};
