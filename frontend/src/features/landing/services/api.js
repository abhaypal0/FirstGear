import {
  getAvailableCourses,
} from "../../dashboard/services/admissionsApi.js";

const courseKeys = {
  "two-wheeler": "two-wheeler",
  "car learner": "car-learner",
  "car + licence": "car-licence",
  refresher: "refresher",
};

export async function getLandingCourses(signal) {
  const courses = await getAvailableCourses(signal);

  return courses.map((course) => ({
    ...course,

    uiKey:
      courseKeys[course.name.trim().toLowerCase()] ||
      (course.vehicleType === "scooter"
        ? "two-wheeler"
        : "car-learner"),
  }));
}

export async function submitEnquiry() {
  // TODO: Connect a public enquiry endpoint when the
  // backend team makes one available.
  //
  // POST /leads currently requires owner/admin authentication.

  throw new Error(
    "Online public enquiry submission is not available yet."
  );
}