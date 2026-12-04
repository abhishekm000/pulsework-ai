import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import api, { BACKEND_ORIGIN } from "../config/api";

const MAX_FILE_SIZE = 2 * 1024 * 1024;

function FileUpload() {
  const [filesList, setFilesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [uploadSuccess, setUploadSuccess] = useState(null);
  const [selectedFileInfo, setSelectedFileInfo] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm();

  useEffect(() => {
    let active = true;

    api
      .get("/upload")
      .then((response) => {
        if (!active) return;
        setFilesList(Array.isArray(response.data) ? response.data : []);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err.response?.data?.message ||
            "Could not fetch uploaded files. Make sure the backend server and MongoDB are running."
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadTick]);

  const fetchFiles = () => {
    setLoading(true);
    setError(null);
    setReloadTick((prev) => prev + 1);
  };

  const onSubmit = async (data) => {
    setError(null);
    setUploadSuccess(null);

    const formData = new FormData();
    formData.append("file", data.file[0]);

    try {
      const response = await api.post("/upload", formData, { timeout: 60000 });
      setUploadSuccess(response.data.message || "File uploaded successfully.");
      setSelectedFileInfo(null);
      reset();
      fetchFiles();
    } catch (err) {
      setError(err.response?.data?.message || "File upload failed.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this uploaded file?")) return;

    setError(null);
    setUploadSuccess(null);
    try {
      await api.delete(`/upload/${id}`);
      setUploadSuccess("File deleted successfully.");
      fetchFiles();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete file.");
    }
  };

  const formatBytes = (bytes = 0) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <section className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#F5E7C6] shadow-sm p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="text-xl font-bold text-[#222222]">File Upload</h2>
            <p className="text-sm text-gray-500 mt-1">
              Upload any file type (max 2 MB) and store it securely in Cloudinary.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchFiles}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-[#FAF3E1] hover:bg-[#F5E7C6] text-sm font-semibold text-[#222222] transition disabled:opacity-60 self-start sm:self-auto"
          >
            {loading ? "Refreshing..." : "↻ Refresh"}
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
          >
            {error}
          </div>
        )}

        {uploadSuccess && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800"
          >
            {uploadSuccess}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="rounded-2xl border-2 border-dashed border-[#F5E7C6] bg-[#FAF3E1]/40 p-6">
            <label
              htmlFor="workspace-file"
              className="block text-sm font-semibold text-[#222222] mb-2"
            >
              Select File
            </label>

            <input
              id="workspace-file"
              type="file"
              className="block w-full text-sm text-gray-600 file:mr-4 file:rounded-xl file:border-0 file:bg-[#FA8112] file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-white hover:file:opacity-90"
              {...register("file", {
                required: "Please select a file",
                onChange: (e) => {
                  const file = e.target.files?.[0];
                  setSelectedFileInfo(
                    file ? { name: file.name, size: file.size } : null
                  );
                },
                validate: {
                  fileSize: (files) =>
                    files[0]?.size <= MAX_FILE_SIZE ||
                    "File size must not exceed 2 MB",
                },
              })}
            />

            {selectedFileInfo && (
              <p className="mt-3 text-xs font-medium text-gray-600">
                Selected:{" "}
                <span className="font-bold">{selectedFileInfo.name}</span> (
                {formatBytes(selectedFileInfo.size)})
              </p>
            )}

            {errors.file && (
              <p className="mt-2 text-xs font-medium text-red-600" role="alert">
                {errors.file.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-xl bg-gradient-to-r from-[#FA8112] to-[#f5a623] px-6 py-3 text-sm font-bold text-white shadow-sm hover:opacity-90 transition disabled:opacity-60"
          >
            {isSubmitting ? "Uploading..." : "Upload File"}
          </button>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-[#F5E7C6] shadow-sm overflow-hidden">
        <div className="p-6 flex items-center justify-between border-b border-gray-100">
          <h3 className="text-lg font-bold text-[#222222]">Uploaded Files</h3>
          <span className="text-sm font-semibold text-[#FA8112]">
            {filesList.length} {filesList.length === 1 ? "File" : "Files"}
          </span>
        </div>

        <div className="divide-y divide-gray-100">
          {loading && filesList.length === 0 ? (
            <p className="p-6 text-center text-sm text-gray-500">
              Loading uploaded files...
            </p>
          ) : filesList.length === 0 ? (
            <p className="p-6 text-center text-sm text-gray-500">
              No files uploaded yet.
            </p>
          ) : (
            filesList.map((file) => (
              <div
                key={file._id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF3E1]/40 transition"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-[#222222] truncate">
                    {file.originalName}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {file.mimetype} • {formatBytes(file.size)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={file.path.startsWith("http") ? file.path : `${BACKEND_ORIGIN}${file.path}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-1.5 rounded-lg bg-[#FAF3E1] hover:bg-[#F5E7C6] text-xs font-semibold text-[#222222] transition"
                  >
                    View File ↗
                  </a>

                  <button
                    type="button"
                    onClick={() => handleDelete(file._id)}
                    className="px-3.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-700 transition"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}

export default FileUpload;
