import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import axios from '../../utils/axios';
import toast from 'react-hot-toast';
import { Search as SearchIcon, Users, Hash, User, ArrowLeft, Loader } from 'lucide-react';

const Search = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ users: [], groups: [], topics: [] });
  const [loading, setLoading] = useState(false);
  const [searchType, setSearchType] = useState('all'); // 'all', 'users', 'groups', 'topics'

  useEffect(() => {
    // Get search query from URL params
    const urlParams = new URLSearchParams(window.location.search);
    const searchQuery = urlParams.get('q');
    if (searchQuery) {
      setQuery(searchQuery);
      performSearch(searchQuery);
    }
  }, []);

  const performSearch = async (searchQuery) => {
    if (!searchQuery.trim()) {
      setResults({ users: [], groups: [], topics: [] });
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams({
        q: searchQuery.trim(),
        ...(searchType !== 'all' && { type: searchType })
      });

      const response = await axios.get(`/api/search?${params}`);
      setResults(response.data.results);
    } catch (error) {
      console.error('Search failed:', error);
      toast.error('Search failed. Please try again.');
      setResults({ users: [], groups: [], topics: [] });
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      // Update URL with search query
      const newUrl = `/search?q=${encodeURIComponent(query.trim())}`;
      navigate(newUrl);
      performSearch(query);
    }
  };

  const handleJoinGroup = async (groupId) => {
    try {
      await axios.post(`/api/groups/${groupId}/join`);
      toast.success('Joined group successfully!');
      // Refresh search results
      performSearch(query);
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to join group';
      toast.error(message);
    }
  };

  const handleSubscribeTopic = async (topicId) => {
    try {
      await axios.post(`/api/topics/${topicId}/subscribe`);
      toast.success('Subscribed to topic successfully!');
      // Refresh search results
      performSearch(query);
    } catch (error) {
      const message = error.response?.data?.error || 'Failed to subscribe to topic';
      toast.error(message);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const totalResults = results.users.length + results.groups.length + results.topics.length;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center mb-4">
          <button
            onClick={() => navigate(-1)}
            className="mr-4 p-2 text-gray-400 hover:text-gray-600"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Search</h1>
            <p className="mt-2 text-gray-600">
              Find users, groups, and topics
            </p>
          </div>
        </div>

        {/* Search Form */}
        <form onSubmit={handleSearch} className="mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <SearchIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search for users, groups, or topics..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="input pl-10 w-full"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="btn-primary px-6"
            >
              {loading ? (
                <div className="flex items-center">
                  <Loader className="h-4 w-4 mr-2 animate-spin" />
                  Searching...
                </div>
              ) : (
                'Search'
              )}
            </button>
          </div>

          {/* Search Type Filter */}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSearchType('all')}
              className={`px-3 py-1 rounded-full text-sm font-medium ${
                searchType === 'all'
                  ? 'bg-primary-100 text-primary-800'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setSearchType('users')}
              className={`px-3 py-1 rounded-full text-sm font-medium ${
                searchType === 'users'
                  ? 'bg-primary-100 text-primary-800'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Users
            </button>
            <button
              type="button"
              onClick={() => setSearchType('groups')}
              className={`px-3 py-1 rounded-full text-sm font-medium ${
                searchType === 'groups'
                  ? 'bg-primary-100 text-primary-800'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Groups
            </button>
            <button
              type="button"
              onClick={() => setSearchType('topics')}
              className={`px-3 py-1 rounded-full text-sm font-medium ${
                searchType === 'topics'
                  ? 'bg-primary-100 text-primary-800'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Topics
            </button>
          </div>
        </form>
      </div>

      {/* Results */}
      {query.trim() && (
        <div>
          {loading ? (
            <div className="text-center py-12">
              <Loader className="mx-auto h-8 w-8 text-gray-400 animate-spin" />
              <p className="mt-2 text-gray-600">Searching...</p>
            </div>
          ) : totalResults === 0 ? (
            <div className="text-center py-12">
              <SearchIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No results found</h3>
              <p className="mt-1 text-sm text-gray-500">
                Try adjusting your search terms or search type
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Users Results */}
              {results.users.length > 0 && (
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <User className="h-5 w-5 mr-2" />
                    Users ({results.users.length})
                  </h2>
                  <div className="grid gap-4">
                    {results.users.map((user) => (
                      <div key={user.id} className="card">
                        <div className="card-body">
                          <div className="flex items-center">
                            <div className="flex-shrink-0">
                              {user.profilePicture ? (
                                <img
                                  className="h-12 w-12 rounded-full"
                                  src={user.profilePicture}
                                  alt={`${user.firstName} ${user.lastName}`}
                                />
                              ) : (
                                <div className="h-12 w-12 rounded-full bg-primary-100 flex items-center justify-center">
                                  <User className="h-6 w-6 text-primary-600" />
                                </div>
                              )}
                            </div>
                            <div className="ml-4 flex-1">
                              <Link
                                to={`/profile/${user.id}`}
                                className="text-lg font-medium text-gray-900 hover:text-primary-600"
                              >
                                {user.firstName} {user.lastName}
                              </Link>
                              {user.workStatus && (
                                <p className="text-sm text-gray-600">{user.workStatus}</p>
                              )}
                              {user.bio && (
                                <p className="text-sm text-gray-500 mt-1 line-clamp-2">{user.bio}</p>
                              )}
                              <p className="text-xs text-gray-400 mt-1">
                                Joined {formatDate(user.createdAt)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Groups Results */}
              {results.groups.length > 0 && (
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <Users className="h-5 w-5 mr-2" />
                    Groups ({results.groups.length})
                  </h2>
                  <div className="grid gap-4">
                    {results.groups.map((group) => (
                      <div key={group.id} className="card">
                        <div className="card-body">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <Link
                                to={`/groups/${group.id}`}
                                className="text-lg font-medium text-gray-900 hover:text-primary-600"
                              >
                                {group.name}
                              </Link>
                              {group.description && (
                                <p className="text-sm text-gray-600 mt-1">{group.description}</p>
                              )}
                              <div className="flex items-center mt-2 text-xs text-gray-500">
                                <span>Created by {group.creator.firstName} {group.creator.lastName}</span>
                                <span className="mx-2">•</span>
                                <span>{formatDate(group.createdAt)}</span>
                                {group.isPrivate && (
                                  <>
                                    <span className="mx-2">•</span>
                                    <span className="text-orange-600">Private</span>
                                  </>
                                )}
                              </div>
                            </div>
                            {!group.isMember && (
                              <button
                                onClick={() => handleJoinGroup(group.id)}
                                className="btn-primary btn-sm"
                              >
                                Join
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Topics Results */}
              {results.topics.length > 0 && (
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <Hash className="h-5 w-5 mr-2" />
                    Topics ({results.topics.length})
                  </h2>
                  <div className="grid gap-4">
                    {results.topics.map((topic) => (
                      <div key={topic.id} className="card">
                        <div className="card-body">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <Link
                                to={`/topics/${topic.id}`}
                                className="text-lg font-medium text-gray-900 hover:text-primary-600"
                              >
                                #{topic.name}
                              </Link>
                              {topic.description && (
                                <p className="text-sm text-gray-600 mt-1">{topic.description}</p>
                              )}
                              <div className="flex items-center mt-2 text-xs text-gray-500">
                                <span>Created by {topic.creator.firstName} {topic.creator.lastName}</span>
                                <span className="mx-2">•</span>
                                <span>{formatDate(topic.createdAt)}</span>
                              </div>
                            </div>
                            {!topic.isSubscribed && (
                              <button
                                onClick={() => handleSubscribeTopic(topic.id)}
                                className="btn-primary btn-sm"
                              >
                                Subscribe
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Search;
