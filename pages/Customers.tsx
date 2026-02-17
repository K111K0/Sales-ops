import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import CustomerCard from '../components/CustomerCard';
import { api } from '../services/api';
import { useStore } from '../store';
import { CustomerClass } from '../types';
import { calculateDistance } from '../utils/location';

const CUSTOMERS_PER_PAGE = 12;

type CustomerFilter = 'all' | 'target' | 'nearby';

const Customers: React.FC = () => {
  const {
    customers,
    fetchCustomers,
    isLoading: storeLoading,
    user,
    searchQuery,
    setSearchQuery,
    activeFilter,
    setFilter,
  } = useStore();

  const [currentPage, setCurrentPage] = useState(1);
  const [localLoading, setLocalLoading] = useState(false);

  const isLoading = storeLoading || localLoading;

  useEffect(() => {
    if (customers.length === 0 && activeFilter === 'all') {
      fetchCustomers();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, activeFilter]);

  const handleFilterChange = async (nextFilter: CustomerFilter) => {
    const previousFilter = activeFilter;
    setFilter(nextFilter);
    setCurrentPage(1);

    if (nextFilter === 'target') {
      setLocalLoading(true);
      try {
        const smartTargets = await api.getSmartTargets(50);

        const targetsWithDistance = user.location
          ? smartTargets.map((customer) => ({
              ...customer,
              distance: calculateDistance(user.location!, customer.location),
            }))
          : smartTargets;

        useStore.setState({ customers: targetsWithDistance });

        if (targetsWithDistance.length > 0) {
          toast.success(`Loaded ${targetsWithDistance.length} Premium & High Potential targets.`);
        } else {
          toast.info('No strategic targets found for class A/B.');
        }
      } catch (error) {
        console.error(error);
        toast.error('Failed to load strategic targets.');
      } finally {
        setLocalLoading(false);
      }
      return;
    }

    if (nextFilter === 'all') {
      await fetchCustomers();
      return;
    }

    if (nextFilter === 'nearby') {
      if (previousFilter === 'target') {
        await fetchCustomers();
      }
      toast.info('Showing customers within 2 km.');
    }
  };

  const filteredCustomers = useMemo(() => {
    return customers.filter((customer) => {
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        customer.name.toLowerCase().includes(query) || customer.district.toLowerCase().includes(query);

      let matchesFilter = true;
      if (activeFilter === 'nearby') {
        matchesFilter = user.location ? (customer.distance ?? Number.POSITIVE_INFINITY) <= 2 : false;
      } else if (activeFilter === 'target') {
        matchesFilter = [CustomerClass.A, CustomerClass.B].includes(customer.classType);
      }

      return matchesSearch && matchesFilter;
    });
  }, [customers, searchQuery, activeFilter, user.location]);

  const totalPages = Math.ceil(filteredCustomers.length / CUSTOMERS_PER_PAGE);
  const startIndex = (currentPage - 1) * CUSTOMERS_PER_PAGE;
  const endIndex = startIndex + CUSTOMERS_PER_PAGE;
  const paginatedCustomers = filteredCustomers.slice(startIndex, endIndex);

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
      return pages;
    }

    pages.push(1);
    if (currentPage > 3) pages.push('...');

    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);
    for (let i = start; i <= end; i++) {
      if (i !== 1 && i !== totalPages) pages.push(i);
    }

    if (currentPage < totalPages - 2) pages.push('...');
    if (totalPages > 1) pages.push(totalPages);

    return pages;
  };

  return (
    <div className="h-full flex flex-col" data-tour="customers-page">
      <div className="sticky top-0 z-10 -mx-4 px-4 py-4 backdrop-blur-xl border-b border-glass-border mb-4 space-y-4">
        <div className="relative">
          <input
            type="text"
            placeholder="Search..."
            className="w-full bg-glass-200 border border-glass-border rounded-xl py-2.5 sm:py-3 pl-10 pr-3 sm:pr-4 text-sm sm:text-base text-white placeholder-glass-muted focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-all"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <svg
            className="absolute left-4 top-3.5 text-glass-muted"
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          <button
            onClick={() => handleFilterChange('all')}
            className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap border transition-all ${
              activeFilter === 'all'
                ? 'bg-brand-600 border-brand-500 text-white shadow-lg shadow-brand-500/20'
                : 'bg-glass-200 border-glass-border text-glass-muted hover:bg-glass-300'
            }`}
          >
            All
          </button>

          <button
            onClick={() => handleFilterChange('target')}
            data-tour="customers-filter-target"
            className={`px-2 sm:px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap border transition-all ${
              activeFilter === 'target'
                ? 'bg-gradient-to-r from-indigo-600 to-fuchsia-600 border-transparent text-white shadow-lg shadow-fuchsia-500/30'
                : 'bg-glass-200 border-glass-border text-glass-muted hover:bg-glass-300'
            }`}
          >
            <span className="inline-flex items-center gap-1">
              <span>💎</span>
              <span className="hidden md:inline">Strategic Targets</span>
              <span className="md:hidden">Target</span>
            </span>
          </button>

          <button
            onClick={() => handleFilterChange('nearby')}
            data-tour="customers-filter-nearby"
            className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap border transition-all ${
              activeFilter === 'nearby'
                ? 'bg-brand-600 border-brand-500 text-white shadow-lg shadow-brand-500/20'
                : 'bg-glass-200 border-glass-border text-glass-muted hover:bg-glass-300'
            }`}
          >
            Nearby (2km)
          </button>
        </div>

        {activeFilter === 'nearby' && (
          <div className="text-xs text-glass-muted animate-in fade-in slide-in-from-top-1 px-1">
            {user.location ? 'Showing customers within 2km.' : 'Waiting for GPS location...'}
          </div>
        )}

        {activeFilter === 'target' && (
          <div className="bg-fuchsia-500/10 border border-fuchsia-500/20 rounded-lg p-3 text-xs text-fuchsia-100 animate-in fade-in slide-in-from-top-1">
            AI engine uses Class A/B defaults from recommendations data:
            A = 103 units @ 82.7% occupancy, B = 70 units @ 65.8%.
            Potential customers are those with past interactions but no activity in the last 30 days.
          </div>
        )}
      </div>

      <div className="flex-1">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-glass-muted">Loading strategic data...</p>
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="text-center py-20 px-6">
            <div className="w-16 h-16 bg-glass-200 rounded-full flex items-center justify-center mx-auto mb-4 text-glass-muted">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">No customers found</h3>
            <p className="text-glass-muted">
              {activeFilter === 'nearby' && !user.location
                ? 'GPS signal is required for nearby filtering.'
                : 'Try adjusting your filters or search terms.'}
            </p>
            <button
              onClick={() => handleFilterChange('all')}
              className="mt-4 px-4 py-2 bg-glass-200 hover:bg-glass-300 rounded-lg text-sm text-white transition-colors"
            >
              View All Customers
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 pb-32 md:pb-8">
              {paginatedCustomers.map((customer) => (
                <CustomerCard key={customer.id} customer={customer} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-6 pb-32 md:pb-8">
                <button
                  onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 bg-glass-200 hover:bg-glass-300 border border-glass-border rounded-lg text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Prev
                </button>

                <div className="flex items-center gap-1">
                  {getPageNumbers().map((page, idx) =>
                    page === '...' ? (
                      <span key={`ellipsis-${idx}`} className="px-2 text-glass-muted">
                        ...
                      </span>
                    ) : (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page as number)}
                        className={`w-10 h-10 rounded-lg font-medium transition-all ${
                          currentPage === page
                            ? 'bg-brand-500 text-white shadow-lg'
                            : 'bg-glass-200 text-glass-muted hover:bg-glass-300 hover:text-white border border-glass-border'
                        }`}
                      >
                        {page}
                      </button>
                    )
                  )}
                </div>

                <button
                  onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 bg-glass-200 hover:bg-glass-300 border border-glass-border rounded-lg text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            )}

            {totalPages > 1 && (
              <div className="text-center text-sm text-glass-muted pb-32 md:pb-8">
                Showing {startIndex + 1}-{Math.min(endIndex, filteredCustomers.length)} of {filteredCustomers.length}{' '}
                customers
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Customers;
