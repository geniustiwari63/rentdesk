# Promises, Async and Errors

## 1. JavaScript Event Loop

### Code

```javascript
console.log("A");

setTimeout(() => console.log("B"), 0);

Promise.resolve().then(() => console.log("C"));

console.log("D");
```

### My Guess

A, D, C, B

### Actual Output

```text
A
D
C
B
```

### Explanation

**A – First console.log**

The first statement runs immediately because it is synchronous code on the call stack.

**D – Second console.log**

The second synchronous statement executes before asynchronous callbacks.

**C – Promise callback**

The Promise callback is added to the microtask queue. Microtasks execute after the current synchronous code finishes.

**B – setTimeout callback**

The setTimeout callback is added to the task queue. It executes after the microtasks have been processed.

### Important Concepts

- **Call stack:** Executes synchronous JavaScript code.
- **Microtask:** Handles Promise callbacks such as `.then()`.
- **Task:** Handles callbacks such as `setTimeout()`.

### Conclusion

JavaScript executes synchronous code first. After the call stack becomes empty, it processes microtasks before moving on to the next task.

## 2. Promises and Async/Await

A Promise represents the eventual completion or failure of an asynchronous operation.

The `async` keyword makes a function return a Promise, while `await` allows us to wait for a Promise to settle.

## 3. HTTP Error Handling

The project uses a custom `HttpError` class that extends the built-in Error class.

It stores the HTTP status code so that the application can identify different HTTP errors.

The `fetchJson()` function uses the built-in fetch API and AbortSignal.timeout() to limit request time.

## 4. Retry Mechanism

The `retry()` function attempts an operation again when an error occurs.

It uses exponential backoff:

- First retry: 200 milliseconds.
- Second retry: 400 milliseconds.
- Third attempt: Final attempt.

Network errors, timeouts and HTTP 5xx errors can be retried. HTTP 4xx errors are not retried.

## 5. Parallel Requests

The `loadAll()` function uses Promise.allSettled() to load multiple URLs in parallel.

It separates successful results into `ok` and unsuccessful results into `failed`.

This ensures that one failed request does not cause successful results from other requests to be lost.