import { useEffect, useState } from 'react';
import { useAuth, useUser } from '@clerk/clerk-react';
import { apiUrl } from '../lib/api';

export function useAuthUser() {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchUserRole() {
      if (!isLoaded || !isSignedIn || !user) {
        setLoading(false);
        return;
      }

      try {
        const token = await getToken();

        const response = await fetch(apiUrl('/api/admin/users'), {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          setUserRole('user');
          setLoading(false);
          return;
        }

        // If successful, user is admin
        setUserRole('admin');
      } catch (error) {
        console.error('Error fetching user role:', error);
        setUserRole('user');
      } finally {
        setLoading(false);
      }
    }

    fetchUserRole();
  }, [isLoaded, isSignedIn, user, getToken]);

  return {
    isLoaded,
    isSignedIn,
    user,
    userRole,
    loading,
    isAdmin: userRole === 'admin',
  };
}
