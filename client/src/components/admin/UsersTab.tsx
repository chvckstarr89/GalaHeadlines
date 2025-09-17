import { useState, useMemo } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Users,
  Shield,
  UserCheck,
  Activity,
  Calendar,
  Eye,
  MousePointer,
  Search,
  Filter,
  Edit,
  ChevronDown,
  ChevronUp,
  Crown,
  User,
  Clock,
  TrendingUp,
  MoreVertical,
  UserX,
  AlertCircle,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { 
  useUsers, 
  useUserAnalytics, 
  useUpdateUserRole, 
  useUpdateUser 
} from '@/hooks/useData';
import { z } from 'zod';

interface User {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
  isAdmin: boolean;
  lastLoginAt: string | null;
  lastActiveAt: string | null;
  pageViews: number;
  sessionCount: number;
  createdAt: string;
  updatedAt: string;
}

interface UserAnalytics {
  totalUsers: number;
  adminUsers: number;
  activeUsers: number;
  totalPageViews: number;
  totalSessions: number;
  averagePageViewsPerUser: number;
  averageSessionsPerUser: number;
}

// Form schema for editing user profile
const editUserFormSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email address'),
});

type EditUserFormData = z.infer<typeof editUserFormSchema>;

const UsersTab = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [adminFilter, setAdminFilter] = useState<'all' | 'admin' | 'user'>('all');
  const [sortBy, setSortBy] = useState<'createdAt' | 'lastLoginAt' | 'lastActiveAt' | 'pageViews' | 'sessionCount'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isRoleDialogOpen, setIsRoleDialogOpen] = useState(false);
  const [newRoleStatus, setNewRoleStatus] = useState<boolean>(false);
  
  const { toast } = useToast();

  // Fetch user analytics
  const { data: analytics, isLoading: analyticsLoading } = useUserAnalytics();

  // Fetch users with filtering and sorting
  const usersOptions = useMemo(() => ({
    isAdmin: adminFilter === 'all' ? undefined : adminFilter === 'admin',
    search: searchQuery || undefined,
    sortBy,
    sortOrder,
    limit: 100, // Show all users for now
    offset: 0,
  }), [adminFilter, searchQuery, sortBy, sortOrder]);

  const { data: usersResponse, isLoading: usersLoading } = useUsers(usersOptions);
  const users: User[] = usersResponse?.users || [];

  // Mutations
  const updateRoleMutation = useUpdateUserRole();
  const updateUserMutation = useUpdateUser();

  // Edit user form
  const editForm = useForm<EditUserFormData>({
    resolver: zodResolver(editUserFormSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
    },
  });

  // Filter users based on search
  const filteredUsers = useMemo(() => {
    if (!searchQuery) return users;
    const query = searchQuery.toLowerCase();
    return users.filter(user => 
      (user.firstName?.toLowerCase().includes(query)) ||
      (user.lastName?.toLowerCase().includes(query)) ||
      (user.email?.toLowerCase().includes(query))
    );
  }, [users, searchQuery]);

  // Helper functions
  const getUserDisplayName = (user: User) => {
    if (user.firstName && user.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    if (user.firstName) return user.firstName;
    if (user.lastName) return user.lastName;
    return user.email || 'Anonymous';
  };

  const getUserInitials = (user: User) => {
    if (user.firstName && user.lastName) {
      return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
    }
    if (user.firstName) return user.firstName[0].toUpperCase();
    if (user.lastName) return user.lastName[0].toUpperCase();
    return user.email?.[0]?.toUpperCase() || 'U';
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Never';
    return format(new Date(dateString), 'MMM d, yyyy h:mm a');
  };

  const getActivityStatus = (user: User) => {
    if (!user.lastActiveAt) return 'inactive';
    const lastActive = new Date(user.lastActiveAt);
    const now = new Date();
    const daysDiff = Math.floor((now.getTime() - lastActive.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysDiff <= 1) return 'active';
    if (daysDiff <= 7) return 'recent';
    if (daysDiff <= 30) return 'moderate';
    return 'inactive';
  };

  const getActivityBadgeColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800 border-green-200';
      case 'recent': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'moderate': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getActivityLabel = (status: string) => {
    switch (status) {
      case 'active': return 'Active';
      case 'recent': return 'Recent';
      case 'moderate': return 'Moderate';
      default: return 'Inactive';
    }
  };

  // Event handlers
  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    editForm.reset({
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      email: user.email || '',
    });
    setIsEditDialogOpen(true);
  };

  const handleRoleToggle = (user: User) => {
    setSelectedUser(user);
    setNewRoleStatus(!user.isAdmin);
    setIsRoleDialogOpen(true);
  };

  const handleConfirmRoleChange = async () => {
    if (!selectedUser) return;

    try {
      await updateRoleMutation.mutateAsync({
        userId: selectedUser.id,
        isAdmin: newRoleStatus,
      });

      toast({
        title: "Role Updated",
        description: `User ${getUserDisplayName(selectedUser)} is now ${newRoleStatus ? 'an admin' : 'a regular user'}`,
      });

      setIsRoleDialogOpen(false);
      setSelectedUser(null);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update user role",
        variant: "destructive",
      });
    }
  };

  const handleEditFormSubmit = async (data: EditUserFormData) => {
    if (!selectedUser) return;

    try {
      await updateUserMutation.mutateAsync({
        userId: selectedUser.id,
        updates: data,
      });

      toast({
        title: "User Updated",
        description: `Profile information for ${data.firstName} ${data.lastName} has been updated`,
      });

      setIsEditDialogOpen(false);
      setSelectedUser(null);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update user",
        variant: "destructive",
      });
    }
  };

  const handleSort = (column: typeof sortBy) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
  };

  // Loading state
  if (analyticsLoading || usersLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="pb-2">
                <div className="h-4 bg-muted rounded w-3/4"></div>
                <div className="h-8 bg-muted rounded w-1/2"></div>
              </CardHeader>
            </Card>
          ))}
        </div>
        <Card className="animate-pulse">
          <CardHeader>
            <div className="h-6 bg-muted rounded w-1/4"></div>
            <div className="h-4 bg-muted rounded w-1/2"></div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-12 bg-muted rounded"></div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Analytics Cards */}
      {analytics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card data-testid="card-total-users">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-total-users">
                {analytics.totalUsers.toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground">
                Registered accounts
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-admin-users">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Admin Users</CardTitle>
              <Crown className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-admin-users">
                {analytics.adminUsers.toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground">
                {analytics.totalUsers > 0 ? 
                  `${((analytics.adminUsers / analytics.totalUsers) * 100).toFixed(1)}% of all users` : 
                  '0% of all users'
                }
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-active-users">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Users</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-active-users">
                {analytics.activeUsers.toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground">
                Last 30 days
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-engagement-metrics">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg. Engagement</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold" data-testid="text-avg-page-views">
                {analytics.averagePageViewsPerUser.toFixed(1)}
              </div>
              <p className="text-xs text-muted-foreground">
                Page views per user
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Users Management */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                User Management
              </CardTitle>
              <CardDescription>
                View and manage user accounts, roles, and permissions
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Search and Filter Controls */}
          <div className="flex flex-col gap-4 mb-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search users by name or email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                    data-testid="input-user-search"
                  />
                </div>
              </div>
              
              <div className="flex gap-2">
                <Select value={adminFilter} onValueChange={(value: 'all' | 'admin' | 'user') => setAdminFilter(value)}>
                  <SelectTrigger className="w-40" data-testid="select-admin-filter">
                    <SelectValue placeholder="Filter by role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Users</SelectItem>
                    <SelectItem value="admin">Admins Only</SelectItem>
                    <SelectItem value="user">Regular Users</SelectItem>
                  </SelectContent>
                </Select>

                <Select 
                  value={`${sortBy}-${sortOrder}`} 
                  onValueChange={(value) => {
                    const [column, order] = value.split('-') as [typeof sortBy, typeof sortOrder];
                    setSortBy(column);
                    setSortOrder(order);
                  }}
                >
                  <SelectTrigger className="w-48" data-testid="select-sort-order">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="createdAt-desc">Newest First</SelectItem>
                    <SelectItem value="createdAt-asc">Oldest First</SelectItem>
                    <SelectItem value="lastLoginAt-desc">Recently Active</SelectItem>
                    <SelectItem value="lastLoginAt-asc">Least Active</SelectItem>
                    <SelectItem value="pageViews-desc">Most Page Views</SelectItem>
                    <SelectItem value="pageViews-asc">Fewest Page Views</SelectItem>
                    <SelectItem value="sessionCount-desc">Most Sessions</SelectItem>
                    <SelectItem value="sessionCount-asc">Fewest Sessions</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            {filteredUsers.length !== users.length && (
              <div className="text-sm text-muted-foreground">
                Showing {filteredUsers.length} of {users.length} users
              </div>
            )}
          </div>

          {/* Users Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[250px]">User</TableHead>
                  <TableHead className="text-center">Role</TableHead>
                  <TableHead className="text-center">Activity Status</TableHead>
                  <TableHead className="text-center">Engagement</TableHead>
                  <TableHead className="text-center">Last Login</TableHead>
                  <TableHead className="text-center">Created</TableHead>
                  <TableHead className="text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <AnimatePresence>
                  {filteredUsers.map((user) => {
                    const activityStatus = getActivityStatus(user);
                    return (
                      <motion.tr
                        key={user.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ duration: 0.2 }}
                        className="group"
                        data-testid={`row-user-${user.id}`}
                      >
                        <TableCell>
                          <div className="flex items-center space-x-3">
                            <Avatar className="h-10 w-10" data-testid={`avatar-user-${user.id}`}>
                              <AvatarImage src={user.profileImageUrl || undefined} />
                              <AvatarFallback>{getUserInitials(user)}</AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-medium" data-testid={`text-user-name-${user.id}`}>
                                {getUserDisplayName(user)}
                              </div>
                              <div className="text-sm text-muted-foreground" data-testid={`text-user-email-${user.id}`}>
                                {user.email || 'No email'}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        
                        <TableCell className="text-center">
                          <Badge
                            variant={user.isAdmin ? 'destructive' : 'secondary'}
                            className={`hover-elevate cursor-pointer ${
                              user.isAdmin 
                                ? 'bg-red-100 text-red-800 hover:bg-red-200 border-red-200' 
                                : 'bg-gray-100 text-gray-800 hover:bg-gray-200 border-gray-200'
                            }`}
                            onClick={() => handleRoleToggle(user)}
                            data-testid={`badge-user-role-${user.id}`}
                          >
                            {user.isAdmin ? (
                              <>
                                <Crown className="h-3 w-3 mr-1" />
                                Admin
                              </>
                            ) : (
                              <>
                                <User className="h-3 w-3 mr-1" />
                                User
                              </>
                            )}
                          </Badge>
                        </TableCell>

                        <TableCell className="text-center">
                          <Badge 
                            variant="outline"
                            className={getActivityBadgeColor(activityStatus)}
                            data-testid={`badge-activity-status-${user.id}`}
                          >
                            {getActivityLabel(activityStatus)}
                          </Badge>
                        </TableCell>

                        <TableCell className="text-center">
                          <div className="space-y-1" data-testid={`engagement-metrics-${user.id}`}>
                            <div className="flex items-center justify-center gap-2">
                              <Eye className="h-3 w-3 text-muted-foreground" />
                              <span className="text-sm">{user.pageViews}</span>
                            </div>
                            <div className="flex items-center justify-center gap-2">
                              <MousePointer className="h-3 w-3 text-muted-foreground" />
                              <span className="text-sm">{user.sessionCount}</span>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="text-center">
                          <div className="text-sm" data-testid={`text-last-login-${user.id}`}>
                            {formatDate(user.lastLoginAt)}
                          </div>
                        </TableCell>

                        <TableCell className="text-center">
                          <div className="text-sm" data-testid={`text-created-at-${user.id}`}>
                            {format(new Date(user.createdAt), 'MMM d, yyyy')}
                          </div>
                        </TableCell>

                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditUser(user)}
                              data-testid={`button-edit-user-${user.id}`}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRoleToggle(user)}
                              data-testid={`button-toggle-role-${user.id}`}
                            >
                              {user.isAdmin ? <UserX className="h-4 w-4" /> : <Shield className="h-4 w-4" />}
                            </Button>
                          </div>
                        </TableCell>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              </TableBody>
            </Table>
            
            {filteredUsers.length === 0 && (
              <div className="text-center py-12">
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold">No users found</h3>
                <p className="text-muted-foreground">
                  {searchQuery ? 'Try adjusting your search criteria' : 'No users match the current filters'}
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Edit User Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent data-testid="dialog-edit-user">
          <DialogHeader>
            <DialogTitle>Edit User Profile</DialogTitle>
            <DialogDescription>
              Update user information. Role changes are handled separately.
            </DialogDescription>
          </DialogHeader>

          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(handleEditFormSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={editForm.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>First Name</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter first name..." 
                          {...field}
                          data-testid="input-edit-first-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editForm.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Last Name</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter last name..." 
                          {...field}
                          data-testid="input-edit-last-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={editForm.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email Address</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Enter email address..." 
                        type="email"
                        {...field}
                        data-testid="input-edit-email"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditDialogOpen(false)}
                  data-testid="button-cancel-edit"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={updateUserMutation.isPending}
                  data-testid="button-save-user"
                >
                  {updateUserMutation.isPending ? 'Saving...' : 'Save Changes'}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Role Change Confirmation Dialog */}
      <AlertDialog open={isRoleDialogOpen} onOpenChange={setIsRoleDialogOpen}>
        <AlertDialogContent data-testid="dialog-role-change">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-amber-500" />
              Confirm Role Change
            </AlertDialogTitle>
            <AlertDialogDescription>
              {selectedUser && (
                <>
                  Are you sure you want to {newRoleStatus ? 'promote' : 'demote'}{' '}
                  <span className="font-semibold">{getUserDisplayName(selectedUser)}</span>{' '}
                  {newRoleStatus ? 'to admin' : 'to regular user'}?
                  
                  {newRoleStatus && (
                    <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-md">
                      <p className="text-sm text-amber-800">
                        <strong>Warning:</strong> Admin users can manage other users, 
                        content, and system settings.
                      </p>
                    </div>
                  )}
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-role-change">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmRoleChange}
              disabled={updateRoleMutation.isPending}
              className={newRoleStatus ? 'bg-amber-600 hover:bg-amber-700' : ''}
              data-testid="button-confirm-role-change"
            >
              {updateRoleMutation.isPending 
                ? 'Updating...' 
                : `${newRoleStatus ? 'Promote to Admin' : 'Demote to User'}`
              }
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default UsersTab;