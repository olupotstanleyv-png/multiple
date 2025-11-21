
import React, { useState } from 'react';
import { User, Briefcase, ArrowRight, Home, FileText, Building2, MapPin, Upload, CheckCircle, Shield, Loader2, Lock, Key } from 'lucide-react';

interface RegistrationPageProps {
  onBack: () => void;
  onRegister: (data: any) => void;
}

type RegType = 'Personal' | 'Business' | 'Company Administrator';

const RegistrationPage: React.FC<RegistrationPageProps> = ({ onBack, onRegister }) => {
  const [regType, setRegType] = useState<RegType>('Personal');
  const [isLoading, setIsLoading] = useState(false);
  const [files, setFiles] = useState<{[key: string]: string}>({});
  
  // Account Fields
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const handleFileChange = (key: string, e: React.ChangeEvent<HTMLInputElement>) => {
      if(e.target.files && e.target.files.length > 0) {
          setFiles(prev => ({...prev, [key]: e.target.files![0].name}));
      }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');

    if (password !== confirmPassword) {
        setPasswordError("Passwords do not match.");
        return;
    }
    
    if (password.length < 6) {
        setPasswordError("Password must be at least 6 characters.");
        return;
    }

    setIsLoading(true);
    
    // Extract Form Data
    const formData = new FormData(e.target as HTMLFormElement);
    const userData: any = {
        username,
        password, // In production, hash this!
        regType,
        documents: files,
        registrationDate: Date.now()
    };

    formData.forEach((value, key) => {
        userData[key] = value;
    });

    setTimeout(() => {
      setIsLoading(false);
      onRegister(userData);
    }, 1500);
  };

  const FileUploadField = ({ label, id }: { label: string, id: string }) => (
      <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 hover:bg-gray-50 transition-colors group text-center">
          <label htmlFor={id} className="cursor-pointer block w-full">
            <div className="mb-2 flex justify-center text-gray-400 group-hover:text-[#075E54] transition-colors">
                <Upload size={24} />
            </div>
            <p className="text-sm font-medium text-gray-700 mb-1">{label}</p>
            <p className="text-xs text-gray-400">{files[id] ? <span className="text-green-600 font-bold">{files[id]}</span> : 'Browse File (PDF, JPEG, PNG)'}</p>
            <input type="file" id={id} className="hidden" onChange={(e) => handleFileChange(id, e)} accept=".pdf,.jpg,.jpeg,.png" />
          </label>
      </div>
  );

  return (
    <div className="min-h-screen font-sans pb-20 relative">
       {/* Background Image */}
      <div 
        className="absolute inset-0 z-0"
        style={{
            backgroundImage: "url('https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=2070&auto=format&fit=crop')", 
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundAttachment: 'fixed'
        }}
      >
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm"></div>
      </div>

      <div className="relative z-10">
        {/* Header */}
        <div className="w-full pt-16 pb-12 text-center text-white px-4">
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4 drop-shadow-lg">Create Account</h1>
            <p className="text-lg md:text-xl text-white/90 max-w-2xl mx-auto">Join our loyalty program and access exclusive offers.</p>
        </div>

        <div className="max-w-5xl mx-auto px-4 md:px-6 mb-6">
             <div className="inline-flex items-center gap-2 text-sm text-white/80 bg-white/10 backdrop-blur-md px-4 py-2 rounded-full hover:bg-white/20 transition-colors cursor-pointer" onClick={onBack}>
                <Home size={16} /> Back to Home
            </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 md:px-6">
            <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-white/20 overflow-hidden">
                <form onSubmit={handleSubmit} className="p-8 md:p-12">
                    
                    {/* 1. Registration Type */}
                    <div className="mb-10">
                        <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2 pb-2 border-b border-gray-100">
                            <Shield size={20} className="text-[#075E54]"/> Select Registration Type
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {['Personal', 'Business', 'Company Administrator'].map((type) => (
                                <button
                                  type="button"
                                  key={type}
                                  onClick={() => setRegType(type as RegType)}
                                  className={`p-4 rounded-xl border-2 text-left transition-all flex items-center justify-between ${regType === type ? 'border-[#075E54] bg-[#075E54]/5 text-[#075E54]' : 'border-gray-200 hover:border-gray-300 text-gray-600'}`}
                                >
                                    <span className="font-bold">{type}</span>
                                    {regType === type && <CheckCircle size={20}/>}
                                </button>
                            ))}
                        </div>
                    </div>

                     {/* Account Credentials */}
                     <div className="mb-10">
                        <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2 pb-2 border-b border-gray-100">
                            <Key size={20} className="text-[#075E54]"/> Account Credentials
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="md:col-span-2">
                                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Username</label>
                                <div className="relative">
                                    <User className="absolute left-3 top-3 text-gray-400" size={18}/>
                                    <input 
                                        required 
                                        name="username"
                                        type="text" 
                                        className="w-full pl-10 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#075E54] focus:outline-none" 
                                        placeholder="Choose a username" 
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Password</label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-3 text-gray-400" size={18}/>
                                    <input 
                                        required 
                                        type="password" 
                                        className="w-full pl-10 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#075E54] focus:outline-none" 
                                        placeholder="Create password" 
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                    />
                                </div>
                            </div>
                             <div>
                                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Confirm Password</label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-3 text-gray-400" size={18}/>
                                    <input 
                                        required 
                                        type="password" 
                                        className={`w-full pl-10 p-3 border rounded-lg focus:ring-2 focus:ring-[#075E54] focus:outline-none ${passwordError ? 'border-red-500' : 'border-gray-300'}`}
                                        placeholder="Confirm password" 
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                    />
                                </div>
                            </div>
                            {passwordError && <p className="text-red-500 text-sm col-span-2 font-medium">{passwordError}</p>}
                        </div>
                    </div>

                    {/* 2. Company Info (Conditional) */}
                    {(regType !== 'Personal') && (
                        <div className="mb-10 animate-fade-in">
                            <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2 pb-2 border-b border-gray-100">
                                <Building2 size={20} className="text-[#075E54]"/> Company Information
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Company Name</label>
                                    <input required name="companyName" type="text" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#075E54] focus:outline-none" placeholder="Company Name" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Company Legal Name</label>
                                    <input required name="companyLegalName" type="text" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#075E54] focus:outline-none" placeholder="Company Legal Name" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Company Email ID</label>
                                    <input required name="companyEmail" type="email" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#075E54] focus:outline-none" placeholder="Company Email ID" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-600 uppercase mb-1">VAT/Tax Number</label>
                                    <input required name="vatNumber" type="text" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#075E54] focus:outline-none" placeholder="VAT/Tax Number" />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* 3. Personal Information */}
                    <div className="mb-10">
                        <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2 pb-2 border-b border-gray-100">
                            <User size={20} className="text-[#075E54]"/> Personal Information
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Job Title</label>
                                <input required name="jobTitle" type="text" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#075E54] focus:outline-none" placeholder="Job Title" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Email</label>
                                <input required name="email" type="email" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#075E54] focus:outline-none" placeholder="Email" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">First Name</label>
                                <input required name="firstName" type="text" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#075E54] focus:outline-none" placeholder="First Name" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Last Name</label>
                                <input required name="lastName" type="text" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#075E54] focus:outline-none" placeholder="Last Name" />
                            </div>
                        </div>
                    </div>

                    {/* 4. Legal Address */}
                    <div className="mb-10">
                        <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2 pb-2 border-b border-gray-100">
                            <MapPin size={20} className="text-[#075E54]"/> Legal Address
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="md:col-span-2">
                                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Street Address</label>
                                <input required name="streetAddress" type="text" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#075E54] focus:outline-none" placeholder="Street Address" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">City</label>
                                <input required name="city" type="text" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#075E54] focus:outline-none" placeholder="City" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Country</label>
                                <input disabled name="country" type="text" className="w-full p-3 border border-gray-300 rounded-lg bg-gray-100 text-gray-500 font-medium" value="United Arab Emirates" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">State/Province</label>
                                <input name="state" type="text" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#075E54] focus:outline-none" placeholder="State/Province" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Zip Code</label>
                                <input name="zipCode" type="text" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#075E54] focus:outline-none" placeholder="Zip Code" />
                            </div>
                             <div>
                                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Phone Number</label>
                                <input required name="phone" type="tel" className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#075E54] focus:outline-none" placeholder="Phone Number" />
                            </div>
                        </div>
                    </div>

                    {/* 5. Documents */}
                    <div className="mb-10">
                        <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2 pb-2 border-b border-gray-100">
                            <FileText size={20} className="text-[#075E54]"/> Documents
                        </h2>
                        <p className="text-sm text-gray-500 mb-6 bg-blue-50 p-3 rounded-lg border border-blue-100 flex items-center gap-2">
                            <FileText size={16} className="text-blue-600"/>
                            File Supported: PDF, JPEG, JPG, PNG. Max Size: 2MB.
                        </p>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <FileUploadField label="Upload Business Permit" id="doc_permit" />
                            <FileUploadField label="Upload Commercial/Trading License" id="doc_license" />
                            <FileUploadField label="Upload VAT Registration Certificate" id="doc_vat" />
                            <FileUploadField label="Upload Owner Passport Copy" id="doc_passport" />
                            <FileUploadField label="Upload National ID" id="doc_id" />
                        </div>
                    </div>

                    {/* Footer / Submit */}
                    <div className="flex flex-col items-center gap-4 pt-8 border-t border-gray-100">
                        <button 
                          type="submit" 
                          disabled={isLoading}
                          className="w-full md:w-auto px-12 py-4 bg-[#075E54] hover:bg-[#064e46] text-white rounded-xl font-bold text-lg shadow-xl transition-all hover:-translate-y-1 flex items-center justify-center gap-3 disabled:opacity-70 disabled:hover:translate-y-0"
                        >
                            {isLoading ? <><Loader2 className="animate-spin"/> Processing...</> : <>Create Account <ArrowRight size={20}/></>}
                        </button>
                        <p className="text-gray-500 text-sm">
                            Already Have an Account? <button type="button" onClick={onBack} className="text-[#075E54] font-bold hover:underline">Sign In</button>
                        </p>
                    </div>

                </form>
            </div>
        </div>
      </div>
    </div>
  );
};

export default RegistrationPage;
