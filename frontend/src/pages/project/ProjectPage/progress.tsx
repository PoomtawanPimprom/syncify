import React, { useState, useEffect } from 'react';
import { apiFetch, apiUrl } from '../../../services/http/client';

function Progress() {
  const [data, setData] = useState<{
    DoneCards: number;
    AllCards: number;
    Progress: number;
  } | null>(null);

  useEffect(() => {
    // Get the project ID from localStorage
    const projectId = Number(localStorage.getItem("projectId"));

    // Check if the project ID exists
    if (projectId) {
      // Call the API endpoint with the project ID
      apiFetch(`${apiUrl}/doneAndAllCards/${projectId}`)
        .then(response => response.json())
        .then(result => {
          // Set the data received from the API
          setData(prevData => ({ ...prevData, ...result.data }));
        })
        .catch(error => console.error('Error fetching data:', error));
    }
  }, []); // Empty dependency array ensures the effect runs only once on mount

  return (
    <div className='fixed bottom-0 right-0 p-4'>
      {data ? (
        <div className='bg-[#1c2b41] p-5 rounded-md'>
          <h2 className=' text-yellow-600'>Progress Information</h2>
          <p className=' text-green-600'>Done Cards: {data.DoneCards}</p>
          <p className='text-blue-500'>All Cards: {data.AllCards}</p>
          <p className='text-white'>Progress: {data.Progress}%</p>
          <div className='mt-2 h-2 rounded-full bg-[#384148] overflow-hidden'>
            <div className='motion-grow h-full rounded-full bg-cyan-500' style={{ transform: `scaleX(${(data.Progress || 0) / 100})` }} />
          </div>
        </div>
      ) : (
        <p className='text-white animate-pulse'>
            Loading progress data...
        </p>
      )}
    </div>
  );
}

export default Progress;
