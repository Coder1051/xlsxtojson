import React, { useState } from 'react';
import axios from 'axios';

function App() {
  const [file, setFile] = useState(null);
  const [originalColumns, setOriginalColumns] = useState([]);
  const [selectedFields, setSelectedFields] = useState([]);
  const [fieldMappings, setFieldMappings] = useState({});
  const [jsonOutput, setJsonOutput] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [step, setStep] = useState(1);
  const [selectAll, setSelectAll] = useState(true);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (selectedFile) => {
    const validTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel'
    ];
    
    if (!validTypes.includes(selectedFile.type)) {
      setError('Please select a valid Excel file (.xlsx or .xls)');
      return;
    }
    
    setFile(selectedFile);
    setError('');
    setJsonOutput(null);
    setOriginalColumns([]);
    setSelectedFields([]);
    setFieldMappings({});
    setStep(1);
    setSelectAll(true);
  };

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelect(e.target.files[0]);
    }
  };

  const handlePreview = async () => {
    if (!file) {
      setError('Please select a file first');
      return;
    }

    setLoading(true);
    setError('');

    const formData = new FormData();
    formData.append('excel', file);
    formData.append('fieldMappings', JSON.stringify({}));
    formData.append('selectedFields', JSON.stringify([]));

    try {
      const response = await axios.post('/api/convert', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.data.success) {
        setOriginalColumns(response.data.originalColumns);
        setSelectedFields(response.data.originalColumns); // Select all by default
        const initialMappings = {};
        response.data.originalColumns.forEach(col => {
          initialMappings[col] = col;
        });
        setFieldMappings(initialMappings);
        setStep(2);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to preview file');
    } finally {
      setLoading(false);
    }
  };

  const handleConvert = async () => {
    if (!file) {
      setError('Please select a file first');
      return;
    }

    if (selectedFields.length === 0) {
      setError('Please select at least one field to include in the JSON output');
      return;
    }

    setLoading(true);
    setError('');

    const formData = new FormData();
    formData.append('excel', file);
    formData.append('fieldMappings', JSON.stringify(fieldMappings));
    formData.append('selectedFields', JSON.stringify(selectedFields));

    try {
      const response = await axios.post('/api/convert', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.data.success) {
        setJsonOutput(response.data.data);
        setStep(3);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to convert file');
    } finally {
      setLoading(false);
    }
  };

  const handleFieldToggle = (field) => {
    setSelectedFields(prev => {
      if (prev.includes(field)) {
        return prev.filter(f => f !== field);
      } else {
        return [...prev, field];
      }
    });
  };

  const handleSelectAllToggle = () => {
    if (selectAll) {
      setSelectedFields([]);
    } else {
      setSelectedFields(originalColumns);
    }
    setSelectAll(!selectAll);
  };

  const handleMappingChange = (originalField, newValue) => {
    setFieldMappings(prev => ({
      ...prev,
      [originalField]: newValue
    }));
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(JSON.stringify(jsonOutput, null, 2));
    alert('JSON copied to clipboard!');
  };

  const downloadJSON = () => {
    const dataStr = JSON.stringify(jsonOutput, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = 'data.json';
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const reset = () => {
    setFile(null);
    setOriginalColumns([]);
    setSelectedFields([]);
    setFieldMappings({});
    setJsonOutput(null);
    setError('');
    setStep(1);
    setSelectAll(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <h1 className="text-4xl font-bold text-gray-800 mb-4">
              Excel to JSON Converter
            </h1>
            <p className="text-gray-600">
              Upload your Excel file, select fields, and customize names for JSON output
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-xl p-8">
            {/* Step Indicator */}
            <div className="flex justify-between mb-8">
              <div className={`flex-1 text-center ${step >= 1 ? 'text-blue-600' : 'text-gray-400'}`}>
                <div className={`w-10 h-10 mx-auto rounded-full flex items-center justify-center ${step >= 1 ? 'bg-blue-600 text-white' : 'bg-gray-300'}`}>
                  1
                </div>
                <p className="mt-2 text-sm">Upload File</p>
              </div>
              <div className={`flex-1 text-center ${step >= 2 ? 'text-blue-600' : 'text-gray-400'}`}>
                <div className={`w-10 h-10 mx-auto rounded-full flex items-center justify-center ${step >= 2 ? 'bg-blue-600 text-white' : 'bg-gray-300'}`}>
                  2
                </div>
                <p className="mt-2 text-sm">Select & Map Fields</p>
              </div>
              <div className={`flex-1 text-center ${step >= 3 ? 'text-blue-600' : 'text-gray-400'}`}>
                <div className={`w-10 h-10 mx-auto rounded-full flex items-center justify-center ${step >= 3 ? 'bg-blue-600 text-white' : 'bg-gray-300'}`}>
                  3
                </div>
                <p className="mt-2 text-sm">Get JSON</p>
              </div>
            </div>

            {/* Step 1: File Upload */}
            {step === 1 && (
              <div>
                <div
                  className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                    dragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'
                  }`}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                >
                  <svg
                    className="mx-auto h-12 w-12 text-gray-400"
                    stroke="currentColor"
                    fill="none"
                    viewBox="0 0 48 48"
                  >
                    <path
                      d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <div className="mt-4">
                    <label htmlFor="file-upload" className="cursor-pointer">
                      <span className="mt-2 block text-sm font-medium text-gray-900">
                        Drop your Excel file here or{' '}
                        <span className="text-blue-600 hover:text-blue-500">browse</span>
                      </span>
                      <input
                        id="file-upload"
                        name="file-upload"
                        type="file"
                        className="sr-only"
                        accept=".xlsx,.xls"
                        onChange={handleFileInput}
                      />
                    </label>
                    <p className="mt-1 text-xs text-gray-500">Excel files only (.xlsx, .xls)</p>
                  </div>
                </div>

                {file && (
                  <div className="mt-4 p-4 bg-gray-50 rounded-lg flex items-center justify-between">
                    <div className="flex items-center">
                      <svg className="h-8 w-8 text-green-500 mr-3" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{file.name}</p>
                        <p className="text-xs text-gray-500">
                          {(file.size / 1024).toFixed(2)} KB
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setFile(null)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                )}

                <button
                  onClick={handlePreview}
                  disabled={!file || loading}
                  className="mt-6 w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                >
                  {loading ? 'Processing...' : 'Preview Fields'}
                </button>
              </div>
            )}

            {/* Step 2: Field Selection and Mapping */}
            {step === 2 && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-lg font-semibold">Select Fields & Customize Names</h3>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={handleSelectAllToggle}
                      className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                    >
                      {selectAll ? 'Deselect All' : 'Select All'}
                    </button>
                    <span className="text-sm text-gray-600">
                      {selectedFields.length} of {originalColumns.length} selected
                    </span>
                  </div>
                </div>
                
                <div className="space-y-3 max-h-96 overflow-y-auto border border-gray-200 rounded-lg p-4">
                  {originalColumns.map((col) => (
                    <div key={col} className={`flex items-center space-x-4 p-3 rounded-lg transition-colors ${
                      selectedFields.includes(col) ? 'bg-blue-50 border border-blue-200' : 'bg-gray-50 border border-gray-200'
                    }`}>
                      <div className="flex items-center">
                        <input
                          type="checkbox"
                          id={`check-${col}`}
                          checked={selectedFields.includes(col)}
                          onChange={() => handleFieldToggle(col)}
                          className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                        />
                      </div>
                      <div className="flex-1">
                        <label htmlFor={`check-${col}`} className="block text-sm font-medium text-gray-700 cursor-pointer">
                          {col}
                        </label>
                      </div>
                      <div className="flex-1">
                        <input
                          type="text"
                          value={fieldMappings[col] || ''}
                          onChange={(e) => handleMappingChange(col, e.target.value)}
                          placeholder="New field name"
                          disabled={!selectedFields.includes(col)}
                          className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                            selectedFields.includes(col) 
                              ? 'border-gray-300 bg-white' 
                              : 'border-gray-200 bg-gray-100 cursor-not-allowed'
                          }`}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {selectedFields.length === 0 && (
                  <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-sm text-yellow-700">
                      ⚠️ Please select at least one field to include in the JSON output
                    </p>
                  </div>
                )}

                <div className="mt-6 flex space-x-4">
                  <button
                    onClick={() => setStep(1)}
                    className="flex-1 bg-gray-200 text-gray-700 py-3 px-4 rounded-lg hover:bg-gray-300 transition-colors"
                  >
                    Back
                  </button>
                  <button
                    onClick={handleConvert}
                    disabled={loading || selectedFields.length === 0}
                    className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                  >
                    {loading ? 'Converting...' : `Convert ${selectedFields.length} Field${selectedFields.length !== 1 ? 's' : ''} to JSON`}
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: JSON Output */}
            {step === 3 && jsonOutput && (
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold">JSON Output</h3>
                  <div className="flex space-x-2">
                    <button
                      onClick={copyToClipboard}
                      className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                    >
                      Copy
                    </button>
                    <button
                      onClick={downloadJSON}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                      Download
                    </button>
                  </div>
                </div>
                <div className="bg-gray-900 rounded-lg p-4 max-h-96 overflow-auto">
                  <pre className="text-green-400 text-sm">
                    {JSON.stringify(jsonOutput, null, 2)}
                  </pre>
                </div>
                <div className="mt-4 text-sm text-gray-600">
                  <p>Total records: {jsonOutput.length}</p>
                  <p>Fields included: {jsonOutput.length > 0 ? Object.keys(jsonOutput[0]).length : 0}</p>
                </div>
                <button
                  onClick={reset}
                  className="mt-6 w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Convert Another File
                </button>
              </div>
            )}

            {/* Error Display */}
            {error && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-600 text-sm">{error}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;