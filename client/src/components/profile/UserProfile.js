import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import axios from '../../utils/axios';
import toast from 'react-hot-toast';
import { Edit, Save, X, User, Briefcase, Heart, Calendar, MessageSquare } from 'lucide-react';

const UserProfile = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [user, setUser] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editForm, setEditForm] = useState({});
  const [userPosts, setUserPosts] = useState([]);
  const [userEvents, setUserEvents] = useState([]);

  const isOwnProfile = currentUser?.id === userId;

  useEffect(() => {
    fetchUserProfile();
    fetchUserActivity();
  }, [userId]);

  const fetchUserProfile = async () => {
    try {
      const response = await axios.get(`/api/users/${userId}`);
      setUser(response.data.user);
      setEditForm({
        firstName: response.data.user.firstName || '',
        lastName: response.data.user.lastName || '',
        workStatus: response.data.user.workStatus || '',
        bio: response.data.user.bio || '',
        funFact: response.data.user.funFact || ''
      });
    } catch (error) {
      console.error('Failed to fetch user profile:', error);
      toast.error('Failed to load user profile');
    } finally {
      setLoading(false);
    }
  };

  const fetchUserActivity = async () => {
    try {
      const [postsResponse, eventsResponse] = await Promise.all([
        axios.get(`/api/users/${userId}/posts`),
        axios.get(`/api/users/${userId}/events`)
      ]);
      
      setUserPosts(postsResponse.data.posts || []);
      setUserEvents(eventsResponse.data.events || []);
    } catch (error) {
      console.error('Failed to fetch user activity:', error);
    }
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditForm({
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      workStatus: user.workStatus || '',
      bio: user.bio || '',
      funFact: user.funFact || ''
    });
  };

  const handleSave = async () => {
    try {
      const response = await axios.patch(`/api/users/${userId}`, editForm);
      setUser(response.data.user);
      setIsEditing(false);
      toast.success('Profile updated successfully!');
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to update profile';
      toast.error(message);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setEditForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <User className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">User not found</h3>
          <p className="text-gray-500">The user you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
        >
          ← Back
        </button>
        
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {user.firstName} {user.lastName}
            </h1>
            <p className="mt-2 text-gray-600">
              {user.workStatus || 'Alumni'}
            </p>
          </div>
          
          {isOwnProfile && (
            <div className="flex space-x-2">
              {isEditing ? (
                <>
                  <button
                    onClick={handleCancel}
                    className="btn-secondary"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    className="btn-primary"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Save
                  </button>
                </>
              ) : (
                <button
                  onClick={handleEdit}
                  className="btn-primary"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Profile
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Information */}
        <div className="lg:col-span-1">
          <div className="card">
            <div className="card-header">
              <h2 className="text-lg font-medium text-gray-900">Profile Information</h2>
            </div>
            
            <div className="card-body space-y-4">
              {/* Profile Picture */}
              <div className="text-center">
                <div className="w-24 h-24 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-2xl font-bold text-primary-700">
                    {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
                  </span>
                </div>
                <p className="text-sm text-gray-500">{user.email}</p>
              </div>

              {/* Work Status */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <Briefcase className="inline h-4 w-4 mr-1" />
                  Work Status
                </label>
                {isEditing ? (
                  <input
                    type="text"
                    name="workStatus"
                    value={editForm.workStatus}
                    onChange={handleInputChange}
                    className="input w-full"
                    placeholder="e.g., Software Developer at TechCorp"
                  />
                ) : (
                  <p className="text-gray-900">{user.workStatus || 'Not specified'}</p>
                )}
              </div>

              {/* Bio */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Bio
                </label>
                {isEditing ? (
                  <textarea
                    name="bio"
                    value={editForm.bio}
                    onChange={handleInputChange}
                    rows={3}
                    className="textarea w-full"
                    placeholder="Tell us about yourself..."
                  />
                ) : (
                  <p className="text-gray-900">{user.bio || 'No bio yet'}</p>
                )}
              </div>

              {/* Fun Fact */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <Heart className="inline h-4 w-4 mr-1" />
                  Fun Fact
                </label>
                {isEditing ? (
                  <input
                    type="text"
                    name="funFact"
                    value={editForm.funFact}
                    onChange={handleInputChange}
                    className="input w-full"
                    placeholder="Share something interesting about yourself..."
                  />
                ) : (
                  <p className="text-gray-900">{user.funFact || 'No fun fact yet'}</p>
                )}
              </div>

              {/* Member Since */}
              <div className="pt-4 border-t border-gray-200">
                <p className="text-sm text-gray-500">
                  Member since {formatDate(user.createdAt)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Activity Feed */}
        <div className="lg:col-span-2">
          <div className="space-y-6">
            {/* Recent Posts */}
            <div className="card">
              <div className="card-header">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-medium text-gray-900">
                    <MessageSquare className="inline h-5 w-5 mr-2" />
                    Recent Posts
                  </h2>
                  <span className="text-sm text-gray-500">{userPosts.length} posts</span>
                </div>
              </div>
              
              <div className="card-body">
                {userPosts.length > 0 ? (
                  <div className="space-y-4">
                    {userPosts.slice(0, 5).map((post) => (
                      <div key={post.id} className="border-b border-gray-200 pb-4 last:border-b-0">
                        <h3 className="font-medium text-gray-900 mb-1">{post.title}</h3>
                        <p className="text-sm text-gray-600 line-clamp-2">{post.body}</p>
                        <p className="text-xs text-gray-500 mt-2">{formatDate(post.createdAt)}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-4">No posts yet</p>
                )}
              </div>
            </div>

            {/* Upcoming Events */}
            <div className="card">
              <div className="card-header">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-medium text-gray-900">
                    <Calendar className="inline h-5 w-5 mr-2" />
                    Upcoming Events
                  </h2>
                  <span className="text-sm text-gray-500">{userEvents.length} events</span>
                </div>
              </div>
              
              <div className="card-body">
                {userEvents.length > 0 ? (
                  <div className="space-y-4">
                    {userEvents.slice(0, 5).map((event) => (
                      <div key={event.id} className="border-b border-gray-200 pb-4 last:border-b-0">
                        <h3 className="font-medium text-gray-900 mb-1">{event.title}</h3>
                        <p className="text-sm text-gray-600 line-clamp-2">{event.description}</p>
                        <p className="text-xs text-gray-500 mt-2">
                          {formatDate(event.eventDate)}
                          {event.location && ` • ${event.location}`}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-4">No upcoming events</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;
