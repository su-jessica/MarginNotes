importScripts('clusters.js');
self.onmessage = ({ data }) => {
  try { self.postMessage({ requestId: data.requestId, groups: LineClusters.cluster(data.notes, data.threshold) }); }
  catch (error) { self.postMessage({ requestId: data.requestId, error: error.message }); }
};
