import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import axios from '../../utils/axios';
import toast from 'react-hot-toast';
import { Hash, Plus, Search, Users, MessageSquare, TrendingUp } from 'lucide-react';

const Topics = () => {
  const { user } = useAuth();
  const [topics, setTopics] = useState([]);
  const [userTopics, setUserTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredTopics, setFilteredTopics] = useState([]);

  useEffect(() => {
    fetchTopics();
    fetchUserTopics();
  }, []);

  useEffect(() => {
    filterTopics();
  }, [topics, searchTerm]);

  const fetchTopics = async () => {
    try {
      const response = await axios.get('/api/topics');
      setTopics(response.data.topics || []);
    } catch (error) {
      console.error('Failed to fetch topics:', error);
      toast.error('Failed to load topics');
    } finally {
      setLoading(false);
    }
  };

  const fetchUserTopics = async () => {
    try {
      const response = await axios.get(`/api/users/${user.id}/topics`);
      setUserTopics(response.data.topics || []);
    } catch (error) {
      console.error('Failed to fetch user topics:', error);
    }
  };

  const filterTopics = () => {
    const filtered = topics.filter(topic =>
      topic.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      topic.description.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredTopics(filtered);
  };

  const handleSubscribe = async (topicId) => {
    try {
      await axios.post(`/api/topics/${topicId}/subscribe`);
      toast.success('Successfully subscribed to topic!');
      fetchUserTopics(); // Refresh user's topics
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to subscribe to topic';
      toast.error(message);
    }
  };

  const handleUnsubscribe = async (topicId) => {
    try {
      await axios.post(`/api/topics/${topicId}/unsubscribe`);
      toast.success('Successfully unsubscribed from topic!');
      fetchUserTopics(); // Refresh user's topics
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to unsubscribe from topic';
      toast.error(message);
    }
  };

  const isUserSubscribed = (topicId) => {
    return userTopics.some(topic => topic.id === topicId);
  };

  const formatSubscriberCount = (count) => {
    if (count === 1) return '1 subscriber';
    return `${count} subscribers`;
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
        <h1 className="text-3xl font-bold text-gray-900">Topics</h1>
        <p className="mt-2 text-gray-600">
          Discover and subscribe to topics that interest you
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
            placeholder="Search topics..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input pl-10 w-full"
          />
        </div>
        
        <Link
          to="/topics/create"
          className="btn-primary flex items-center justify-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          Create Topic
        </Link>
      </div>

      {/* Topics Grid */}
      {filteredTopics.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTopics.map((topic) => {
            const isSubscribed = isUserSubscribed(topic.id);
            
            return (
              <div key={topic.id} className="card hover:shadow-md transition-shadow">
                <div className="card-header">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                        <Hash className="w-5 h-5 text-purple-600" />
                      </div>
                      <h3 className="text-lg font-medium text-gray-900">{topic.name}</h3>
                    </div>
                    {topic.isPrivate && (
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                        Private
                      </span>
                    )}
                  </div>
                </div>
                
                <div className="card-body">
                  <p className="text-gray-600 mb-4 line-clamp-3">
                    {topic.description}
                  </p>
                  
                  <div className="flex items-center text-sm text-gray-500 space-x-4 mb-4">
                    <span className="flex items-center">
                      <Users className="h-4 w-4 mr-1" />
                      {formatSubscriberCount(topic.subscriberCount || 0)}
                    </span>
                    <span className="flex items-center">
                      <MessageSquare className="h-4 w-4 mr-1" />
                      {topic.postCount || 0} posts
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <Link
                      to={`/topics/${topic.id}`}
                      className="text-sm text-primary-600 hover:text-primary-500 font-medium"
                    >
                      View Posts
                    </Link>
                    
                    {isSubscribed ? (
                      <button
                        onClick={() => handleUnsubscribe(topic.id)}
                        className="btn-danger btn-sm"
                      >
                        Unsubscribe
                      </button>
                    ) : (
                      <button
                        onClick={() => handleSubscribe(topic.id)}
                        className="btn-primary btn-sm"
                      >
                        Subscribe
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
          <Hash className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {searchTerm ? 'No topics found' : 'No topics available'}
          </h3>
          <p className="text-gray-500 mb-6">
            {searchTerm 
              ? 'Try adjusting your search terms'
              : 'Be the first to create a topic for your interests!'
            }
          </p>
          {!searchTerm && (
            <Link to="/topics/create" className="btn-primary">
              <Plus className="h-4 w-4 mr-2" />
              Create First Topic
            </Link>
          )}
        </div>
      )}

      {/* Quick Stats */}
      <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <div className="card-body text-center">
            <Hash className="mx-auto h-8 w-8 text-purple-600 mb-2" />
            <p className="text-2xl font-bold text-gray-900">{topics.length}</p>
            <p className="text-sm text-gray-500">Total Topics</p>
          </div>
        </div>
        
        <div className="card">
          <div className="card-body text-center">
            <TrendingUp className="mx-auto h-8 w-8 text-green-600 mb-2" />
            <p className="text-2xl font-bold text-gray-900">{userTopics.length}</p>
            <p className="text-sm text-gray-500">Your Topics</p>
          </div>
        </div>
        
        <div className="card">
          <div className="card-body text-center">
            <MessageSquare className="mx-auto h-8 w-8 text-blue-600 mb-2" />
            <p className="text-2xl font-bold text-gray-900">
              {topics.reduce((total, topic) => total + (topic.postCount || 0), 0)}
            </p>
            <p className="text-sm text-gray-500">Total Posts</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Topics;
