import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import axios from '../../utils/axios';
import {
  MessageSquare,
  Calendar,
  Users,
  TrendingUp,
  Plus,
  Clock,
  MapPin
} from 'lucide-react';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [events, setEvents] = useState([]);
  const [stats, setStats] = useState({
    totalPosts: 0,
    totalEvents: 0,
    totalGroups: 0,
    totalTopics: 0
  });
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      
      // Fetch user's posts with error handling
      let postsData = [];
      try {
        const postsResponse = await axios.get(`/api/users/${user.id}/posts`);
        postsData = postsResponse.data.posts || [];
      } catch (error) {
        console.warn('Failed to fetch posts:', error);
        postsData = [];
      }
      setPosts(postsData.slice(0, 5)); // Show only 5 recent posts
      
      // Fetch user's events with error handling
      let eventsData = [];
      try {
        const eventsResponse = await axios.get(`/api/users/${user.id}/events`);
        eventsData = eventsResponse.data.events || [];
      } catch (error) {
        console.warn('Failed to fetch events:', error);
        eventsData = [];
      }
      setEvents(eventsData.slice(0, 5)); // Show only 5 upcoming events
      
      // Fetch user's groups with error handling
      let groupsData = [];
      try {
        const groupsResponse = await axios.get(`/api/users/${user.id}/groups`);
        groupsData = groupsResponse.data.groups || [];
      } catch (error) {
        console.warn('Failed to fetch groups:', error);
        groupsData = [];
      }
      
      // Fetch user's topics with error handling
      let topicsData = [];
      try {
        const topicsResponse = await axios.get(`/api/users/${user.id}/topics`);
        topicsData = topicsResponse.data.topics || [];
      } catch (error) {
        console.warn('Failed to fetch topics:', error);
        topicsData = [];
      }
      
      setStats({
        totalPosts: postsData.length,
        totalEvents: eventsData.length,
        totalGroups: groupsData.length,
        totalTopics: topicsData.length
      });
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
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
      {/* Welcome Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          Welcome back, {user?.firstName || 'Alumni'}! 👋
        </h1>
        <p className="mt-2 text-gray-600">
          Here's what's happening in your Alumni Network
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="card">
          <div className="card-body">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                  <MessageSquare className="w-5 h-5 text-blue-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Total Posts</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.totalPosts}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-green-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Total Events</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.totalEvents}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Users className="w-5 h-5 text-purple-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Groups</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.totalGroups}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-orange-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Topics</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.totalTopics}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Posts */}
        <div className="card">
          <div className="card-header">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium text-gray-900">Recent Posts</h2>
              <Link
                to="/timeline"
                className="text-sm text-primary-600 hover:text-primary-500 font-medium"
              >
                View all
              </Link>
            </div>
          </div>
          <div className="card-body">
            {posts.length > 0 ? (
              <div className="space-y-4">
                {posts.map((post) => (
                  <div key={post.id} className="border-b border-gray-200 pb-4 last:border-b-0">
                    <div className="flex items-start space-x-3">
                      <div className="flex-shrink-0">
                        <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                                                   <span className="text-sm font-medium text-primary-700">
                           {post.author?.firstName?.charAt(0) || 'U'}
                         </span>
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          {post.title || 'Untitled Post'}
                        </p>
                        <p className="text-sm text-gray-500 mt-1">
                          By {post.author?.firstName || 'Unknown'} {post.author?.lastName || 'User'} • {formatDate(post.createdAt)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <MessageSquare className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No posts yet</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Start connecting with your network by creating your first post.
                </p>
                <div className="mt-6">
                  <Link
                    to="/posts/create"
                    className="btn-primary"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create Post
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Upcoming Events */}
        <div className="card">
          <div className="card-header">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium text-gray-900">Upcoming Events</h2>
              <Link
                to="/calendar"
                className="text-sm text-primary-600 hover:text-primary-500 font-medium"
              >
                View all
              </Link>
            </div>
          </div>
          <div className="card-body">
            {events.length > 0 ? (
              <div className="space-y-4">
                {events.map((event) => (
                  <div key={event.id} className="border-b border-gray-200 pb-4 last:border-b-0">
                    <div className="flex items-start space-x-3">
                      <div className="flex-shrink-0">
                        <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                          <Calendar className="w-5 h-5 text-green-600" />
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          {event.title || 'Untitled Event'}
                        </p>
                        <div className="flex items-center text-sm text-gray-500 mt-1 space-x-4">
                          <span className="flex items-center">
                            <Clock className="h-4 w-4 mr-1" />
                            {event.eventDate ? `${formatDate(event.eventDate)} at ${formatTime(event.eventDate)}` : 'Date TBD'}
                          </span>
                          {event.location && (
                            <span className="flex items-center">
                              <MapPin className="h-4 w-4 mr-1" />
                              {event.location}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Calendar className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No upcoming events</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Create an event to start planning activities with your network.
                </p>
                <div className="mt-6">
                  <Link
                    to="/events/create"
                    className="btn-primary"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create Event
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-8">
        <h2 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            to="/posts/create"
            className="card hover:shadow-md transition-shadow cursor-pointer"
          >
            <div className="card-body text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                <MessageSquare className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-sm font-medium text-gray-900">Create Post</h3>
              <p className="text-xs text-gray-500 mt-1">Share something with your network</p>
            </div>
          </Link>

          <Link
            to="/events/create"
            className="card hover:shadow-md transition-shadow cursor-pointer"
          >
            <div className="card-body text-center">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                <Calendar className="w-6 h-6 text-green-600" />
              </div>
              <h3 className="text-sm font-medium text-gray-900">Create Event</h3>
              <p className="text-xs text-gray-500 mt-1">Organize a meetup or workshop</p>
            </div>
          </Link>

          <Link
            to="/groups"
            className="card hover:shadow-md transition-shadow cursor-pointer"
          >
            <div className="card-body text-center">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                <Users className="w-6 h-6 text-purple-600" />
              </div>
              <h3 className="text-sm font-medium text-gray-900">Join Groups</h3>
              <p className="text-xs text-gray-500 mt-1">Connect with like-minded people</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
