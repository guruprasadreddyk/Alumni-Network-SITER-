import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import axios from '../../utils/axios';
import toast from 'react-hot-toast';
import { ArrowLeft, Hash, Calendar, MessageSquare, Plus, UserPlus, UserMinus } from 'lucide-react';

const TopicDetail = () => {
  const { topicId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [topic, setTopic] = useState(null);
  const [subscribers, setSubscribers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('posts');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [isUnsubscribing, setIsUnsubscribing] = useState(false);

  useEffect(() => {
    fetchTopicData();
  }, [topicId]);

  const fetchTopicData = async () => {
    try {
      setLoading(true);
      const [topicResponse, subscribersResponse, postsResponse] = await Promise.all([
        axios.get(`/api/topics/${topicId}`),
        axios.get(`/api/topics/${topicId}/subscribers`),
        axios.get(`/api/posts/topic/${topicId}`)
      ]);
      
      setTopic(topicResponse.data.topic);
      setSubscribers(subscribersResponse.data.subscribers || []);
      setPosts(postsResponse.data.posts || []);
      setIsSubscribed(subscribersResponse.data.subscribers?.some(sub => sub.id === user.id) || false);
    } catch (error) {
      console.error('Failed to fetch topic data:', error);
      toast.error('Failed to load topic information');
      navigate('/topics');
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async () => {
    setIsSubscribing(true);
    try {
      await axios.post(`/api/topics/${topicId}/join`);
      toast.success('Successfully subscribed to the topic!');
      fetchTopicData(); // Refresh data
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to subscribe to topic';
      toast.error(message);
    } finally {
      setIsSubscribing(false);
    }
  };

  const handleUnsubscribe = async () => {
    setIsUnsubscribing(true);
    try {
      await axios.delete(`/api/topics/${topicId}/leave`);
      toast.success('Successfully unsubscribed from the topic');
      fetchTopicData(); // Refresh data
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to unsubscribe from topic';
      toast.error(message);
    } finally {
      setIsUnsubscribing(false);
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

  if (!topic) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Topic Not Found</h1>
          <p className="text-gray-600 mb-6">The topic you're looking for doesn't exist.</p>
          <button
            onClick={() => navigate('/topics')}
            className="btn-primary"
          >
            Back to Topics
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
            <div className="flex items-center space-x-2 mb-2">
              <Hash className="h-6 w-6 text-primary-600" />
              <h1 className="text-3xl font-bold text-gray-900">{topic.name}</h1>
            </div>
            <p className="mt-2 text-gray-600">{topic.description}</p>
            <div className="mt-4 flex items-center space-x-4 text-sm text-gray-500">
              <div className="flex items-center space-x-1">
                <Hash className="h-4 w-4" />
                <span>{subscribers.length} {subscribers.length === 1 ? 'subscriber' : 'subscribers'}</span>
              </div>
              <div className="flex items-center space-x-1">
                <Calendar className="h-4 w-4" />
                <span>Created {formatDate(topic.createdAt)}</span>
              </div>
            </div>
          </div>
          
          <div className="flex space-x-3">
            {isSubscribed ? (
              <button
                onClick={handleUnsubscribe}
                disabled={isUnsubscribing}
                className="btn-secondary"
              >
                {isUnsubscribing ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 mr-2"></div>
                    Unsubscribing...
                  </div>
                ) : (
                  <div className="flex items-center">
                    <UserMinus className="h-4 w-4 mr-2" />
                    Unsubscribe
                  </div>
                )}
              </button>
            ) : (
              <button
                onClick={handleSubscribe}
                disabled={isSubscribing}
                className="btn-primary"
              >
                {isSubscribing ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Subscribing...
                  </div>
                ) : (
                  <div className="flex items-center">
                    <UserPlus className="h-4 w-4 mr-2" />
                    Subscribe
                  </div>
                )}
              </button>
            )}
            
            {isSubscribed && (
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
              onClick={() => setActiveTab('subscribers')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'subscribers'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Hash className="inline h-4 w-4 mr-2" />
              Subscribers ({subscribers.length})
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
                  Be the first to share something about this topic!
                </p>
                {isSubscribed && (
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

        {activeTab === 'subscribers' && (
          <div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {subscribers.map((subscriber) => (
                <div key={subscriber.id} className="card">
                  <div className="card-body">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
                        <span className="text-lg font-medium text-primary-700">
                          {subscriber.firstName.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {subscriber.firstName} {subscriber.lastName}
                        </p>
                        <p className="text-sm text-gray-500">
                          {subscriber.email}
                        </p>
                        {subscriber.id === topic.creatorId && (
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
              <h3 className="mt-2 text-sm font-medium text-gray-900">Topic Events</h3>
              <p className="mt-1 text-sm text-gray-500">
                Events related to this topic will appear here.
              </p>
              {isSubscribed && (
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

export default TopicDetail;
