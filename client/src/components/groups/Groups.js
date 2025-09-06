import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import axios from '../../utils/axios';
import toast from 'react-hot-toast';
import { Users, Plus, Search, Hash, Calendar, MessageSquare } from 'lucide-react';

const Groups = () => {
  const { user } = useAuth();
  const [groups, setGroups] = useState([]);
  const [userGroups, setUserGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredGroups, setFilteredGroups] = useState([]);

  useEffect(() => {
    fetchGroups();
    fetchUserGroups();
  }, []);

  useEffect(() => {
    filterGroups();
  }, [groups, searchTerm]);

  const fetchGroups = async () => {
    try {
      const response = await axios.get('/api/groups');
      setGroups(response.data.groups || []);
    } catch (error) {
      console.error('Failed to fetch groups:', error);
      toast.error('Failed to load groups');
    } finally {
      setLoading(false);
    }
  };

  const fetchUserGroups = async () => {
    try {
      const response = await axios.get(`/api/users/${user.id}/groups`);
      setUserGroups(response.data.groups || []);
    } catch (error) {
      console.error('Failed to fetch user groups:', error);
    }
  };

  const filterGroups = () => {
    const filtered = groups.filter(group =>
      group.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      group.description.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredGroups(filtered);
  };

  const handleJoinGroup = async (groupId) => {
    try {
      await axios.post(`/api/groups/${groupId}/join`);
      toast.success('Successfully joined group!');
      fetchUserGroups(); // Refresh user's groups
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to join group';
      toast.error(message);
    }
  };

  const handleLeaveGroup = async (groupId) => {
    try {
      await axios.post(`/api/groups/${groupId}/leave`);
      toast.success('Successfully left group!');
      fetchUserGroups(); // Refresh user's groups
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to leave group';
      toast.error(message);
    }
  };

  const isUserInGroup = (groupId) => {
    return userGroups.some(group => group.id === groupId);
  };

  const formatMemberCount = (count) => {
    if (count === 1) return '1 member';
    return `${count} members`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Groups</h1>
        <p className="mt-2 text-gray-600">
          Connect with like-minded alumni through specialized groups
        </p>
      </div>

      {/* Search and Actions */}
      <div className="flex flex-col sm:flex-row gap-4 mb-8">
        <div className="flex-1 relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Search groups..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input pl-10 w-full"
          />
        </div>
        
        <Link
          to="/groups/create"
          className="btn-primary flex items-center justify-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          Create Group
        </Link>
      </div>

      {/* Groups Grid */}
      {filteredGroups.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredGroups.map((group) => {
            const isMember = isUserInGroup(group.id);
            
            return (
              <div key={group.id} className="card hover:shadow-md transition-shadow">
                <div className="card-header">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center">
                        <Users className="w-5 h-5 text-primary-600" />
                      </div>
                      <h3 className="text-lg font-medium text-gray-900">{group.name}</h3>
                    </div>
                    {group.isPrivate && (
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                        Private
                      </span>
                    )}
                  </div>
                </div>
                
                <div className="card-body">
                  <p className="text-gray-600 mb-4 line-clamp-3">
                    {group.description}
                  </p>
                  
                  <div className="flex items-center text-sm text-gray-500 space-x-4 mb-4">
                    <span className="flex items-center">
                      <Users className="h-4 w-4 mr-1" />
                      {formatMemberCount(group.memberCount || 0)}
                    </span>
                    {group.topic && (
                      <span className="flex items-center">
                        <Hash className="h-4 w-4 mr-1" />
                        {group.topic.name}
                      </span>
                    )}
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <Link
                      to={`/groups/${group.id}`}
                      className="text-sm text-primary-600 hover:text-primary-500 font-medium"
                    >
                      View Details
                    </Link>
                    
                    {isMember ? (
                      <button
                        onClick={() => handleLeaveGroup(group.id)}
                        className="btn-danger btn-sm"
                      >
                        Leave Group
                      </button>
                    ) : (
                      <button
                        onClick={() => handleJoinGroup(group.id)}
                        className="btn-primary btn-sm"
                      >
                        Join Group
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-12">
          <Users className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {searchTerm ? 'No groups found' : 'No groups available'}
          </h3>
          <p className="text-gray-500 mb-6">
            {searchTerm 
              ? 'Try adjusting your search terms'
              : 'Be the first to create a group for your interests!'
            }
          </p>
          {!searchTerm && (
            <Link to="/groups/create" className="btn-primary">
              <Plus className="h-4 w-4 mr-2" />
              Create First Group
            </Link>
          )}
        </div>
      )}

      {/* Quick Stats */}
      <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <div className="card-body text-center">
            <Users className="mx-auto h-8 w-8 text-primary-600 mb-2" />
            <p className="text-2xl font-bold text-gray-900">{groups.length}</p>
            <p className="text-sm text-gray-500">Total Groups</p>
          </div>
        </div>
        
        <div className="card">
          <div className="card-body text-center">
            <Users className="mx-auto h-8 w-8 text-green-600 mb-2" />
            <p className="text-2xl font-bold text-gray-900">{userGroups.length}</p>
            <p className="text-sm text-gray-500">Your Groups</p>
          </div>
        </div>
        
        <div className="card">
          <div className="card-body text-center">
            <MessageSquare className="mx-auto h-8 w-8 text-purple-600 mb-2" />
            <p className="text-2xl font-bold text-gray-900">
              {groups.reduce((total, group) => total + (group.memberCount || 0), 0)}
            </p>
            <p className="text-sm text-gray-500">Total Members</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Groups;
