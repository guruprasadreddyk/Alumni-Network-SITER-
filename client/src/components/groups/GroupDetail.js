import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import axios from '../../utils/axios';
import toast from 'react-hot-toast';
import { ArrowLeft, Users, Calendar, MessageSquare, Plus, UserPlus, UserMinus } from 'lucide-react';
import Timeline from '../timeline/Timeline';

const GroupDetail = () => {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [group, setGroup] = useState(null);
  const [members, setMembers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('posts');
  const [isMember, setIsMember] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);

  useEffect(() => {
    fetchGroupData();
  }, [groupId]);

  const fetchGroupData = async () => {
    try {
      setLoading(true);
      const [groupResponse, membersResponse, postsResponse] = await Promise.all([
        axios.get(`/api/groups/${groupId}`),
        axios.get(`/api/groups/${groupId}/members`),
        axios.get(`/api/posts/group/${groupId}`)
      ]);
      
      setGroup(groupResponse.data.group);
      setMembers(membersResponse.data.members || []);
      setPosts(postsResponse.data.posts || []);
      setIsMember(membersResponse.data.members?.some(member => member.id === user.id) || false);
    } catch (error) {
      console.error('Failed to fetch group data:', error);
      toast.error('Failed to load group information');
      navigate('/groups');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinGroup = async () => {
    setIsJoining(true);
    try {
      await axios.post(`/api/groups/${groupId}/join`);
      toast.success('Successfully joined the group!');
      fetchGroupData(); // Refresh data
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to join group';
      toast.error(message);
    } finally {
      setIsJoining(false);
    }
  };

  const handleLeaveGroup = async () => {
    setIsLeaving(true);
    try {
      await axios.delete(`/api/groups/${groupId}/leave`);
      toast.success('Successfully left the group');
      fetchGroupData(); // Refresh data
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to leave group';
      toast.error(message);
    } finally {
      setIsLeaving(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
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

  if (!group) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Group Not Found</h1>
          <p className="text-gray-600 mb-6">The group you're looking for doesn't exist or you don't have access to it.</p>
          <button
            onClick={() => navigate('/groups')}
            className="btn-primary"
          >
            Back to Groups
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </button>
        
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{group.name}</h1>
            <p className="mt-2 text-gray-600">{group.description}</p>
            <div className="mt-4 flex items-center space-x-4 text-sm text-gray-500">
              <div className="flex items-center space-x-1">
                <Users className="h-4 w-4" />
                <span>{members.length} {members.length === 1 ? 'member' : 'members'}</span>
              </div>
              <div className="flex items-center space-x-1">
                <Calendar className="h-4 w-4" />
                <span>Created {formatDate(group.createdAt)}</span>
              </div>
              {group.isPrivate && (
                <span className="badge bg-red-100 text-red-800">Private</span>
              )}
            </div>
          </div>
          
          <div className="flex space-x-3">
            {isMember ? (
              <button
                onClick={handleLeaveGroup}
                disabled={isLeaving}
                className="btn-secondary"
              >
                {isLeaving ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 mr-2"></div>
                    Leaving...
                  </div>
                ) : (
                  <div className="flex items-center">
                    <UserMinus className="h-4 w-4 mr-2" />
                    Leave Group
                  </div>
                )}
              </button>
            ) : (
              <button
                onClick={handleJoinGroup}
                disabled={isJoining}
                className="btn-primary"
              >
                {isJoining ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Joining...
                  </div>
                ) : (
                  <div className="flex items-center">
                    <UserPlus className="h-4 w-4 mr-2" />
                    Join Group
                  </div>
                )}
              </button>
            )}
            
            {isMember && (
              <Link
                to="/posts/create"
                className="btn-primary"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Post
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-8">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('posts')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'posts'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <MessageSquare className="inline h-4 w-4 mr-2" />
              Posts ({posts.length})
            </button>
            <button
              onClick={() => setActiveTab('members')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'members'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Users className="inline h-4 w-4 mr-2" />
              Members ({members.length})
            </button>
            <button
              onClick={() => setActiveTab('calendar')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'calendar'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Calendar className="inline h-4 w-4 mr-2" />
              Events
            </button>
          </nav>
        </div>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'posts' && (
          <div>
            {posts.length > 0 ? (
              <div className="space-y-6">
                {posts.map((post) => (
                  <div key={post.id} className="card hover:shadow-md transition-shadow">
                    <div className="card-body">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                            <span className="text-sm font-medium text-primary-700">
                              {post.author.firstName.charAt(0)}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {post.author.firstName} {post.author.lastName}
                            </p>
                            <p className="text-sm text-gray-500">
                              {formatDate(post.createdAt)}
                            </p>
                          </div>
                        </div>
                      </div>
                      
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        <Link
                          to={`/posts/${post.id}`}
                          className="hover:text-primary-600 transition-colors"
                        >
                          {post.title}
                        </Link>
                      </h3>
                      <p className="text-gray-700 line-clamp-3">
                        {post.body}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <MessageSquare className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No posts yet</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Be the first to share something with the group!
                </p>
                {isMember && (
                  <div className="mt-6">
                    <Link
                      to="/posts/create"
                      className="btn-primary"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Create Post
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'members' && (
          <div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {members.map((member) => (
                <div key={member.id} className="card">
                  <div className="card-body">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
                        <span className="text-lg font-medium text-primary-700">
                          {member.firstName.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {member.firstName} {member.lastName}
                        </p>
                        <p className="text-sm text-gray-500">
                          {member.email}
                        </p>
                        {member.id === group.creatorId && (
                          <span className="inline-block mt-1 text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">
                            Creator
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'calendar' && (
          <div>
            <div className="text-center py-12">
              <Calendar className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">Group Events</h3>
              <p className="mt-1 text-sm text-gray-500">
                Events for this group will appear here.
              </p>
              {isMember && (
                <div className="mt-6">
                  <Link
                    to="/events/create"
                    className="btn-primary"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create Event
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default GroupDetail;
