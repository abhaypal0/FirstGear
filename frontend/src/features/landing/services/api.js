import {
  courses,
  enquiries,
  TODAY,
} from "../../../data/mock.js";

// =====================================
// LOCAL STORAGE CONFIGURATION
// =====================================

const STORAGE_KEY =
  "firstgear-website-enquiries";

// =====================================
// LOAD PREVIOUS WEBSITE ENQUIRIES
// =====================================

function readSavedEnquiries() {
  try {
    const saved =
      localStorage.getItem(STORAGE_KEY);

    const parsed = saved
      ? JSON.parse(saved)
      : [];

    return Array.isArray(parsed)
      ? parsed
      : [];

  } catch {
    return [];
  }
}

// Restore website enquiries into the
// shared mock enquiry collection.

const savedEnquiries = readSavedEnquiries();

const missingEnquiries =
  savedEnquiries.filter(
    (record) =>
      record?.id &&
      !enquiries.some(
        (item) => item.id === record.id
      )
  );

enquiries.unshift(
  ...missingEnquiries
);

// =====================================
// GET AVAILABLE COURSES
// =====================================

export function getLandingCourses() {

  // TODO: Fetch published courses from Odoo.

  return courses.map(
    (course) => ({ ...course })
  );
}

// =====================================
// SUBMIT ENQUIRY
// =====================================

export async function submitEnquiry({
  name,
  phone,
  location,
  courseId,
}) {

  // TODO: Replace this mock implementation
  // with an Odoo CRM lead creation request.

  const cleanName = name.trim();

  const cleanLocation = location.trim();

  const digits = phone.replace(/\D/g, "");

  const mobileNumber =
    digits.length === 12 &&
    digits.startsWith("91")
      ? digits.slice(2)
      : digits;

  if (
    !cleanName ||
    !cleanLocation ||
    !courseId
  ) {
    throw new Error(
      "Please complete all required fields."
    );
  }

  if (!/^[6-9]\d{9}$/.test(mobileNumber)) {

    throw new Error(
      "Please enter a valid 10-digit Indian mobile number."
    );

  }

  const selectedCourse = courses.find(
    (course) => course.id === courseId
  );

  if (!selectedCourse) {
    throw new Error(
      "Please select a valid driving course."
    );
  }

  const newEnquiry = {
    id: `WEB-${crypto.randomUUID()}`,
    name: cleanName,
    phone: `+91 ${mobileNumber}`,
    location: cleanLocation,
    courseId,
    source: "Website",
    status: "new",
    date: TODAY,
  };

  const updatedEnquiries = [
    newEnquiry,
    ...readSavedEnquiries(),
  ];

  try {

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(updatedEnquiries)
    );

  } catch {

    throw new Error(
      "Unable to save your enquiry in this browser."
    );

  }

  // Update the shared mock array so the
  // dashboard receives the new enquiry.

  enquiries.unshift(newEnquiry);

  return {
    success: true,
    enquiry: newEnquiry,
    courseName: selectedCourse.name,
  };
}